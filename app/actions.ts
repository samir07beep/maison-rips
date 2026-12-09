"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { allocate } from "@/lib/allocation";
import { createSession, currentUser, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { runSeed } from "@/prisma/seed-core";

const EUR = (c: number) => c;

async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== "ADMIN") redirect("/admin");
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

  if (user.balanceCents < pack.priceCents) redirect(`/paquets/${slug}?erreur=solde`);

  let product;
  try {
    product = await allocate(pack.id);
  } catch {
    redirect(`/paquets/${slug}?erreur=epuise`);
  }

  const order = await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { balanceCents: { decrement: pack.priceCents } } });
    await tx.transaction.create({ data: { userId: user.id, type: "DEBIT", amountCents: pack.priceCents, note: `Paquet — ${pack.name}` } });
    const o = await tx.order.create({
      data: { userId: user.id, packId: pack.id, productId: product.id, priceCents: pack.priceCents },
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
    const rate = 62;
    const amount = Math.round((product.priceCents * rate) / 100);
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
    const amount = Math.round(item.product.priceCents * 0.62);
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
    data: { rtp: rtp > 0 && rtp < 1 ? rtp : 0.6, active, rarityWeights: JSON.stringify(weights) },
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
