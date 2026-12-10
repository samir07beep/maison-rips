"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { allocate, packOdds } from "@/lib/allocation";
import { createSession, currentUser, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { runSeed } from "@/prisma/seed-core";
import { buybackRate, setSetting } from "@/lib/settings";
import { log as audit } from "@/lib/audit";

const EUR = (c: number) => c;

async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "ADMIN") redirect("/admin");
  return u;
}

async function logAdmin(action: string, detail: string) {
  const u = await requireAdmin();
  await audit(u.id, action, detail);
  return u;
}

export async function registerAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!name || !email.includes("@") || password.length < 8) {
    redirect("/connexion?erreur=champs");
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) redirect("/connexion?erreur=existe");

  const user = await prisma.user.create({
    data: {
      name, email, passwordHash: hashPassword(password), balanceCents: 60000,
      transactions: { create: { type: "CREDIT", amountCents: 60000, note: "Crédit de bienvenue" } },
    },
  });
  await createSession(user.id);
  redirect("/paquets");
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !verifyPassword(password, user.passwordHash)) {
    redirect("/connexion?erreur=identifiants");
  }
  if (user.suspended) redirect("/connexion?erreur=suspendu");
  await createSession(user.id);
  redirect("/compte");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function setLocaleAction(formData: FormData) {
  const v = String(formData.get("locale") || "fr");
  const jar = await cookies();
  jar.set("mr_lang", v === "en" ? "en" : "fr", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setCurrencyAction(formData: FormData) {
  const value = String(formData.get("currency") || "EUR");
  const jar = await cookies();
  jar.set("mr_cur", ["EUR", "USD", "CAD"].includes(value) ? value : "EUR", {
    path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax",
  });
  revalidatePath("/", "layout");
}

export async function buyPackAction(formData: FormData) {
  const user = await requireUser();
  const slug = String(formData.get("slug"));
  const pack = await prisma.pack.findUnique({ where: { slug } });
  if (!pack) redirect("/paquets");

  const odds = await packOdds(pack.id);
  const priceCents = odds.priceCents;

  if (user.balanceCents < priceCents) redirect(`/paquets/${slug}?erreur=solde`);

  let product;
  try {
    product = await allocate(pack.id);
  } catch {
    redirect(`/paquets/${slug}?erreur=epuise`);
  }

  const order = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { balanceCents: { decrement: priceCents } } });
    await tx.transaction.create({ data: { userId: user.id, type: "DEBIT", amountCents: priceCents, note: `Mystery box — ${pack.name}` } });
    const o = await tx.order.create({
      data: { userId: user.id, packId: pack.id, productId: product.id, priceCents: priceCents },
    });
    await tx.item.create({ data: { userId: user.id, productId: product.id, status: "PENDING", acquiredVia: "PACK" } });
    return o;
  });

  redirect(`/ouvrir/${order.id}`);
}

export async function claimAction(formData: FormData) {
  const user = await requireUser();
  const orderId = String(formData.get("orderId"));
  const mode = String(formData.get("mode"));

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { pack: true } });
  if (!order || order.userId !== user.id || !order.productId) redirect("/collection");

  const product = await prisma.product.findUnique({
  where: { id: order.productId },
  include: { brand: true },
});
  if (!product) redirect("/collection");

  const item = await prisma.item.findFirst({
    where: { userId: user.id, productId: product.id, status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });
  if (!item) redirect("/collection");

  if (mode === "KEEP") {
    await prisma.item.update({ where: { id: item.id }, data: { status: "KEPT" } });
    redirect("/collection");
  }

  if (mode === "SELL") {
    const settings = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    void settings;
    const rate = await buybackRate();
    const amount = Math.round(product.priceCents * rate);
    await prisma.$transaction([
      prisma.item.update({ where: { id: item.id }, data: { status: "SOLD" } }),
      prisma.user.update({ where: { id: user.id }, data: { balanceCents: { increment: amount } } }),
      prisma.transaction.create({ data: { userId: user.id, type: "CREDIT", amountCents: amount, note: `Rachat — ${product.brand.name ?? ""} ${product.name}` } }),
    ]);
    redirect("/portefeuille");
  }

  if (mode === "LIST") {
    await prisma.$transaction([
      prisma.item.update({ where: { id: item.id }, data: { status: "LISTED" } }),
      prisma.listing.create({ data: { productId: product.id, sellerId: user.id, priceCents: Math.round(product.priceCents * 0.9) } }),
    ]);
    redirect("/collection");
  }

  if (mode === "SHIP") {
    await prisma.$transaction([
      prisma.item.update({ where: { id: item.id }, data: { status: "SHIPPING" } }),
      prisma.shipment.create({ data: { userId: user.id, itemId: item.id, address: "Adresse enregistrée" } }),
    ]);
    redirect("/compte");
  }

  redirect("/collection");
}

export async function itemAction(formData: FormData) {
  const user = await requireUser();
  const itemId = String(formData.get("itemId"));
  const mode = String(formData.get("mode"));
  const item = await prisma.item.findUnique({ where: { id: itemId }, include: { product: true } });
  if (!item || item.userId !== user.id) redirect("/collection");

  if (mode === "SELL") {
    const amount = Math.round(item.product.priceCents * (await buybackRate()));
    await prisma.$transaction([
      prisma.item.update({ where: { id: item.id }, data: { status: "SOLD" } }),
      prisma.user.update({ where: { id: user.id }, data: { balanceCents: { increment: amount } } }),
      prisma.transaction.create({ data: { userId: user.id, type: "CREDIT", amountCents: amount, note: `Rachat — ${item.product.name}` } }),
    ]);
  }
  if (mode === "LIST") {
    await prisma.$transaction([
      prisma.item.update({ where: { id: item.id }, data: { status: "LISTED" } }),
      prisma.listing.create({ data: { productId: item.productId, sellerId: user.id, priceCents: Math.round(item.product.priceCents * 0.9) } }),
    ]);
  }
  if (mode === "SHIP") {
    await prisma.$transaction([
      prisma.item.update({ where: { id: item.id }, data: { status: "SHIPPING" } }),
      prisma.shipment.create({ data: { userId: user.id, itemId: item.id, address: "Adresse au dossier" } }),
    ]);
  }
  revalidatePath("/collection");
  redirect("/collection");
}

export async function depositAction(formData: FormData) {
  const user = await requireUser();
  const amount = Math.round(Number(formData.get("amount")) * 100);
  if (!amount || amount < 1000) redirect("/portefeuille?erreur=montant");

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { balanceCents: { increment: amount } } }),
    prisma.transaction.create({ data: { userId: user.id, type: "CREDIT", amountCents: amount, note: "Recharge — carte" } }),
  ]);
  revalidatePath("/portefeuille");
  redirect("/portefeuille");
}

export async function buyListingAction(formData: FormData) {
  const user = await requireUser();
  const listingId = String(formData.get("listingId"));
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, include: { product: true } });
  if (!listing) redirect("/marche");
  if (user.balanceCents < listing.priceCents) redirect("/marche?erreur=solde");

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { balanceCents: { decrement: listing.priceCents } } }),
    prisma.transaction.create({ data: { userId: user.id, type: "DEBIT", amountCents: listing.priceCents, note: `Marché — ${listing.product.name}` } }),
    prisma.item.create({ data: { userId: user.id, productId: listing.productId, status: "KEPT", acquiredVia: "MARKET" } }),
    prisma.listing.delete({ where: { id: listing.id } }),
  ]);
  revalidatePath("/marche");
  redirect("/collection");
}

export async function dispatchAction(formData: FormData) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") redirect("/admin");
  await prisma.shipment.update({
    where: { id: String(formData.get("shipmentId")) },
    data: { status: "EXPÉDIÉ" },
  });
  revalidatePath("/admin");
}

export async function updatePackAction(formData: FormData) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") redirect("/admin");
  const id = String(formData.get("packId"));
  const priceCents = Math.round(Number(formData.get("price")) * 100);
  if (priceCents > 0) await prisma.pack.update({ where: { id }, data: { priceCents } });
  revalidatePath("/admin");
}

export async function updateStockAction(formData: FormData) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") redirect("/admin");
  await prisma.product.update({
    where: { id: String(formData.get("productId")) },
    data: { stock: Math.max(0, Math.floor(Number(formData.get("stock")))) },
  });
  revalidatePath("/admin");
}

export async function seedAction(formData: FormData) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") redirect("/admin");
  const force = formData.get("force") === "1";
  const [packs, products] = await Promise.all([prisma.pack.count(), prisma.product.count()]);
  if (!force && (packs > 0 || products > 0)) redirect(`/admin?seed=skip&p=${products}&k=${packs}`);
  const r = await runSeed(prisma);
  const admin = await prisma.user.findUnique({ where: { email: "admin@maison-rips.fr" } });
  if (admin) await createSession(admin.id);
  revalidatePath("/", "layout");
  redirect(`/admin?seed=ok&p=${r.products}&k=${r.packs}`);
}

export async function setPackEconomyAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("packId"));
  const rtp = Number(formData.get("rtp")) / 100;
  const active = formData.get("active") === "1";

  const weights: Record<string, number> = {};
  for (const r of ["COMMUN", "PEU_COMMUN", "RARE", "EPIQUE", "LEGENDAIRE", "MYTHIQUE"]) {
    const v = Number(formData.get(`w_${r}`));
    if (Number.isFinite(v) && v > 0) weights[r] = v;
  }

  await prisma.pack.update({
    where: { id },
    data: { rtp: rtp > 0 && rtp < 1 ? rtp : 0.6, active, rarityWeights: JSON.stringify(weights), priceOverrideCents: null },
  });
  revalidatePath("/admin");
  revalidatePath("/paquets");
}

export async function adjustBalanceAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const cents = Math.round(Number(formData.get("amount")) * 100);
  if (!cents) redirect("/admin");
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { balanceCents: { increment: cents } } }),
    prisma.transaction.create({
      data: { userId, type: cents > 0 ? "CREDIT" : "DEBIT", amountCents: Math.abs(cents), note: "Ajustement bureau" },
    }),
  ]);
  revalidatePath("/admin");
}

export async function toggleSuspendAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u || u.role === "ADMIN") redirect("/admin");
  await prisma.user.update({ where: { id: userId }, data: { suspended: !u.suspended } });
  revalidatePath("/admin");
}

export async function toggleRoleAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) redirect("/admin");
  await prisma.user.update({ where: { id: userId }, data: { role: u.role === "ADMIN" ? "USER" : "ADMIN" } });
  revalidatePath("/admin");
}

export async function refundOrderAction(formData: FormData) {
  const id = String(formData.get("orderId"));
  await logAdmin("remboursement", id);
  const o = await prisma.order.findUnique({ where: { id } });
  if (!o) redirect("/admin/commandes");
  await prisma.$transaction([
    prisma.user.update({ where: { id: o.userId }, data: { balanceCents: { increment: o.priceCents } } }),
    prisma.transaction.create({ data: { userId: o.userId, type: "CREDIT", amountCents: o.priceCents, note: "Remboursement bureau" } }),
    prisma.item.updateMany({ where: { userId: o.userId, productId: o.productId ?? "", status: "PENDING" }, data: { status: "SOLD" } }),
  ]);
  revalidatePath("/admin/commandes");
}

export async function deleteListingAction(formData: FormData) {
  await logAdmin("annonce retirée", String(formData.get("listingId")));
  await prisma.listing.delete({ where: { id: String(formData.get("listingId")) } });
  revalidatePath("/admin/marche");
}

export async function saveSettingsAction(formData: FormData) {
  await logAdmin("réglages", "mise à jour");
  const rate = Number(formData.get("buybackRate"));
  if (Number.isFinite(rate) && rate >= 0 && rate <= 100) await setSetting("buybackRate", String(Math.round(rate)));
  const welcome = Number(formData.get("welcome"));
  if (Number.isFinite(welcome) && welcome >= 0) await setSetting("welcomeCents", String(Math.round(welcome * 100)));
  revalidatePath("/admin/reglages");
}

export async function resetWeightsAction(formData: FormData) {
  await logAdmin("poids réinitialisés", String(formData.get("packId")));
  const id = String(formData.get("packId"));
  const pack = await prisma.pack.findUnique({ where: { id } });
  if (!pack) redirect("/admin");
  const { DEFAULT_WEIGHTS } = await import("@/lib/pricing");
  const w = DEFAULT_WEIGHTS[pack.tier.trim().toLowerCase()] ?? DEFAULT_WEIGHTS["entrée"];
  await prisma.pack.update({ where: { id }, data: { rarityWeights: JSON.stringify(w) } });
  revalidatePath("/admin");
}

export async function setProductImageAction(formData: FormData) {
  await logAdmin("image", String(formData.get("productId")));
  const url = String(formData.get("url") || "").trim();
  if (!url) redirect("/admin/catalogue");
  await prisma.product.update({ where: { id: String(formData.get("productId")) }, data: { imageKeys: JSON.stringify([url]) } });
  revalidatePath("/admin/catalogue");
}

export async function resetPasswordAction(formData: FormData) {
  await logAdmin("mot de passe", String(formData.get("userId")));
  const pw = String(formData.get("password") || "");
  if (pw.length < 8) redirect("/admin/utilisateurs");
  const { hashPassword } = await import("@/lib/auth");
  await prisma.user.update({ where: { id: String(formData.get("userId")) }, data: { passwordHash: hashPassword(pw) } });
  revalidatePath("/admin/utilisateurs");
}

export async function importProductsAction(formData: FormData) {
  await logAdmin("import", "catalogue");
  const raw = String(formData.get("rows") || "");
  const { rarityFor } = await import("@/lib/pricing");
  let n = 0;
  for (const line of raw.split("\n")) {
    const c = line.split("|").map((x) => x.trim());
    if (c.length < 5 || !c[0] || !c[1] || !c[2]) continue;
    const [slug, name, brand, category, eur, stock] = c;
    const price = Number(eur);
    if (!Number.isFinite(price) || price <= 0) continue;
    const b = await prisma.brand.upsert({ where: { name: brand }, update: {}, create: { name: brand } });
    await prisma.product.upsert({
      where: { slug },
      update: { name, category: category || "Accessoires", priceCents: Math.round(price * 100), stock: Math.max(0, Math.floor(Number(stock) || 0)) },
      create: {
        slug, name, category: category || "Accessoires", condition: "Neuf", rarity: rarityFor(price),
        priceCents: Math.round(price * 100), costCents: Math.round(price * 100 * 0.62),
        stock: Math.max(0, Math.floor(Number(stock) || 0)), imageKeys: "[]", brandId: b.id,
      },
    });
    n++;
  }
  revalidatePath("/admin/catalogue");
  redirect(`/admin/catalogue?import=${n}`);
}

export async function toggleMembershipAction(formData: FormData) {
  await logAdmin("affectation", String(formData.get("productId")));
  const productId = String(formData.get("productId"));
  const packIds = formData.getAll("packIds").map(String);
  const packs = await prisma.pack.findMany({ select: { id: true } });
  for (const p of packs) {
    const inIt = packIds.includes(p.id);
    const exists = await prisma.packItem.findUnique({ where: { packId_productId: { packId: p.id, productId } } });
    if (inIt && !exists) await prisma.packItem.create({ data: { packId: p.id, productId, weight: 1 } });
    else if (!inIt && exists) await prisma.packItem.delete({ where: { id: exists.id } });
  }
  revalidatePath("/admin/catalogue");
}

export async function deleteProductAction(formData: FormData) {
  await logAdmin("pièce supprimée", String(formData.get("productId")));
  const id = String(formData.get("productId"));
  await prisma.$transaction([
    prisma.packItem.deleteMany({ where: { productId: id } }),
    prisma.listing.deleteMany({ where: { productId: id } }),
    prisma.item.updateMany({ where: { productId: id }, data: { status: "SOLD" } }),
    prisma.product.delete({ where: { id } }),
  ]);
  revalidatePath("/admin/catalogue");
}

export async function deleteUserAction(formData: FormData) {
  const admin = await logAdmin("compte supprimé", String(formData.get("userId")));
  const id = String(formData.get("userId"));
  if (id === admin.id) redirect("/admin/utilisateurs");
  await prisma.$transaction([
    prisma.shipment.deleteMany({ where: { userId: id } }),
    prisma.listing.deleteMany({ where: { sellerId: id } }),
    prisma.item.deleteMany({ where: { userId: id } }),
    prisma.order.deleteMany({ where: { userId: id } }),
    prisma.transaction.deleteMany({ where: { userId: id } }),
    prisma.user.delete({ where: { id } }),
  ]);
  revalidatePath("/admin/utilisateurs");
}

export async function topUpCatalogueAction() {
  await logAdmin("catalogue complété", "petites pièces");
  const { FILLER } = await import("@/lib/filler");
  const { rarityFor } = await import("@/lib/pricing");
  const packs = await prisma.pack.findMany({ where: { slug: { in: ["essentiel", "signature", "icone"] } } });

  for (const [slug, name, brand, cat, eur, stock] of FILLER) {
    const b = await prisma.brand.upsert({ where: { name: brand }, update: {}, create: { name: brand } });
    const prod = await prisma.product.upsert({
      where: { slug },
      update: { stock: { increment: 5 } },
      create: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.round(eur * 100), costCents: Math.round(eur * 100 * 0.62),
        stock, imageKeys: "[]", brandId: b.id,
      },
    });
    for (const pk of packs) {
      if (pk.slug === "icone" && eur < 90) continue;
      await prisma.packItem.upsert({
        where: { packId_productId: { packId: pk.id, productId: prod.id } },
        update: {},
        create: { packId: pk.id, productId: prod.id, weight: 1 },
      });
    }
  }
  revalidatePath("/admin");
  revalidatePath("/paquets");
  redirect("/admin?seed=ok&p=42&k=0");
}

export async function seedProductsOnlyAction() {
  await logAdmin("catalogue", "ajout de pièces");
  const { FILLER } = await import("@/lib/filler");
  const { EXTRA } = await import("@/lib/catalogue-extra");
  const { rarityFor } = await import("@/lib/pricing");
  const packs = await prisma.pack.findMany();
  const byTier = new Map(packs.map((p) => [p.tier.trim().toLowerCase(), p.id]));

  let n = 0;
  for (const [slug, name, brand, cat, eur, stock] of [...EXTRA, ...FILLER]) {
    const b = await prisma.brand.upsert({ where: { name: brand }, update: {}, create: { name: brand } });
    const prod = await prisma.product.upsert({
      where: { slug },
      update: { name, priceCents: Math.round(eur * 100) },
      create: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.round(eur * 100), costCents: Math.round(eur * 100 * 0.62),
        stock, imageKeys: "[]", brandId: b.id,
      },
    });
    n++;
    for (const [tier, min] of [["entrée", 0], ["signature", 0], ["icône", 90], ["élite", 400], ["royale", 1800]] as [string, number][]) {
      const pid = byTier.get(tier);
      if (!pid || eur < min) continue;
      await prisma.packItem.upsert({
        where: { packId_productId: { packId: pid, productId: prod.id } },
        update: {}, create: { packId: pid, productId: prod.id, weight: 1 },
      });
    }
  }
  revalidatePath("/admin/catalogue");
  redirect(`/admin/catalogue?import=${n}`);
}

export async function setPriceOverrideAction(formData: FormData) {
  await logAdmin("prix forcé", String(formData.get("packId")));
  const id = String(formData.get("packId"));
  const raw = String(formData.get("price") || "").trim();
  const cents = raw === "" ? null : Math.round(Number(raw) * 100);
  await prisma.pack.update({
    where: { id },
    data: { priceOverrideCents: cents && cents > 0 ? cents : null },
  });
  revalidatePath("/admin");
  revalidatePath("/paquets");
}

export async function clearPriceOverrideAction(formData: FormData) {
  await logAdmin("prix auto", String(formData.get("packId")));
  await prisma.pack.update({ where: { id: String(formData.get("packId")) }, data: { priceOverrideCents: null } });
  revalidatePath("/admin");
  revalidatePath("/paquets");
}

export async function recomputeRarityAction() {
  await logAdmin("raretés recalculées", "catalogue");
  const { rarityFor } = await import("@/lib/pricing");
  const products = await prisma.product.findMany({ select: { id: true, priceCents: true, rarity: true } });
  let n = 0;
  for (const p of products) {
    const r = rarityFor(p.priceCents / 100);
    if (r !== p.rarity) { await prisma.product.update({ where: { id: p.id }, data: { rarity: r } }); n++; }
  }
  revalidatePath("/admin");
  revalidatePath("/paquets");
  redirect(`/admin?seed=ok&p=${n}&k=0`);
}
