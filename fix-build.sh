#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    for f in lib/hypedrop-clone.ts prisma/seed-core.ts app/actions.ts app/admin/page.tsx \
             components/Hero.tsx app/page.tsx tailwind.config.ts lib/boxart.ts; do
      [ -f "$f" ] && { mkdir -p "$B/$(basename "$ROOT/$T")/$(dirname "$f")"; cp "$f" "$B/$(basename "$ROOT/$T")/$f"; }
    done
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

w lib/hypedrop-clone.ts <<'F_EOF'
const C = "https://imgix.hypedrop.com/";
const V = "https://imgix.ancientgaming.io/images/";

/** Boxes reprises de HypeDrop : nom, palier, visuel, RTP. */
export const BOXES = [
  { slug: "budget-comeback", name: "Budget Comeback", tier: "Entrée", tagline: "Le retour du petit budget. Vouchers et pièces d'entrée.", artKey: `${C}images/HypeDrop_Budget%20comeback_Box_Design_Export.png`, rtp: 0.45 },
  { slug: "lucky-off", name: "Lucky Off", tier: "Entrée", tagline: "Petit prix, tout le catalogue. La porte d'entrée.", artKey: `${C}images/HypeDrop_Lucky%20off_Box_Design_Export.png`, rtp: 0.45 },
  { slug: "rivals", name: "Rivals", tier: "Entrée", tagline: "Duels de cartes et codes jeu.", artKey: `${C}HypeDrop_Box_Rivals_Export.png`, rtp: 0.44 },
  { slug: "take-a-flight", name: "Take a Flight", tier: "Signature", tagline: "Snacks, cartes, petits lots.", artKey: `${C}images/HypeDrop_Take%20a%20flight_Box_Design_Export.png`, rtp: 0.42 },
  { slug: "bland", name: "Bland", tier: "Signature", tagline: "Le quotidien bien fait.", artKey: `${C}HypeDrop_Box_Bland_Export.png`, rtp: 0.40 },
  { slug: "simple-joys", name: "Simple Joys", tier: "Signature", tagline: "Ce qui fait plaisir sans se ruiner.", artKey: `${C}HypeDrop_Simple%20joys_Box_Design_Export.png`, rtp: 0.38 },
  { slug: "home-alone", name: "Home Alone", tier: "Icône", tagline: "Nostalgie, snacks et pièces collectors.", artKey: `${C}images/boxes/HypeDrop_Home-Alone%20new.png`, rtp: 0.38 },
  { slug: "minecraft", name: "Minecraft", tier: "Icône", tagline: "LEGO, codes jeu et goodies.", artKey: `${C}HypeDrop_Minecraft.png`, rtp: 0.38 },
  { slug: "setup-booster", name: "Setup Booster", tier: "Élite", tagline: "Périphériques et matériel de bureau.", artKey: `${C}images/HypeDrop_Setup%20booster_Box_Design_Export.png`, rtp: 0.34 },
  { slug: "snow", name: "Snow", tier: "Élite", tagline: "Blanc, froid, tranchant. Horlogerie et joaillerie.", artKey: `${C}images/boxes/HypeDrop_SNOW.png`, rtp: 0.33 },
  { slug: "great-eggspectations", name: "Great Eggspectations", tier: "Royale", tagline: "Le coffre. Pièces à l'unité.", artKey: `${C}HypeDrop_GREAT-EGGSPECTATIONS.png`, rtp: 0.30 },
];

/** Produits relevés sur HypeDrop, avec leur visuel d'origine. */
export const ITEMS: [string, string, string, string, number, number, string][] = [
  ["voucher-003", "Voucher 0,03 €", "HypeDrop", "Voucher", 0.03, 240, `${V}HypeDrop_Voucher_Cents.png`],
  ["voucher-005", "Voucher 0,05 €", "HypeDrop", "Voucher", 0.05, 220, `${V}HypeDrop_Voucher_Cents.png`],
  ["voucher-025", "Voucher 0,25 €", "HypeDrop", "Voucher", 0.25, 200, `${V}HypeDrop_Voucher_Cents.png`],
  ["voucher-050", "Voucher 0,50 €", "HypeDrop", "Voucher", 0.5, 190, `${V}HypeDrop_Vouchers_0%2C25to1.png`],
  ["voucher-100", "Voucher 1 €", "HypeDrop", "Voucher", 1, 180, `${V}HypeDrop_Vouchers_0%2C25to1.png`],
  ["voucher-250", "Voucher 2,50 €", "HypeDrop", "Voucher", 2.5, 160, `${V}HypeDrop_Vouchers_1%2C25to3.png`],
  ["voucher-400", "Voucher 4 €", "HypeDrop", "Voucher", 4, 140, `${V}HypeDrop_Vouchers_3to10.png`],
  ["voucher-500", "Voucher 5 €", "HypeDrop", "Voucher", 5, 120, `${V}HypeDrop_Vouchers_3to10.png`],
  ["voucher-1000", "Voucher 10 €", "HypeDrop", "Voucher", 10, 90, `${V}HypeDrop_Vouchers_3to10.png`],
  ["voucher-1250", "Voucher 12,50 €", "HypeDrop", "Voucher", 12.5, 70, `${V}HypeDrop_Vouchers_3to10.png`],
  ["mtg-marshmallow", "Marshmallow - Terrifying Snowman - Ursula's Return", "Magic", "Cartes", 0.03, 150, `${C}Marshmallow%20-%20Terrifying%20Snowman%20-%20Ursula's%20Return%2051-204%20NM%20(English)%20high_quality.png`],
  ["mamoswine-ex", "Mamoswine ex - Journey Together 079/159", "Pokémon", "Cartes", 0.61, 170, `${C}Mamoswine%20ex%20Ultra%20Rare%20%23079%20SP%20(EN)%20high_quality.png`],
  ["dudunsparce-ex", "Dudunsparce ex - Journey Together 121/159", "Pokémon", "Cartes", 0.61, 170, `${C}Dudunsparce%20ex%20Ultra%20Rare%20%23121%20NM%20(EN)%20high_quality.png`],
  ["bellibolt-ex", "Iono's Bellibolt ex - Journey Together 172/159", "Pokémon", "Cartes", 2.5, 130, `${C}Iono's%20Bellibolt%20ex%20Full-Art%20%23172%20NM%20(EN)%20high_quality.png`],
  ["iron-leaves", "Iron Leaves ex - Prismatic Evolution 176/131", "Pokémon", "Cartes", 5.79, 100, `${C}images/Pokemon%20TCG%20Iron%20Leaves%20ex%20Secret%20Rare%20176-131%20NM%20(EN)%20high_quality.png`],
  ["spike-energy", "Spike Energy - Journey Together 190/159", "Pokémon", "Cartes", 7.99, 90, `${C}Spike%20Energy%20Gold%20Secret%20Rare%20%23190%20SP%20(EN)%20high_quality.png`],
  ["amarys-sv", "Amarys - Prismatic Evolution 170/131", "Pokémon", "Cartes", 16.49, 60, `${C}images/Pokemon%20TCG%20Amarys%20Special%20Illustration%20Rare%20170-134%20NM%20(EN)%20high_quality.png`],
  ["sylveon-tech-sticker", "Sylveon Tech Sticker Blister 3 Booster", "Pokémon", "Cartes", 59.99, 30, `${C}images/Pokemon%20TCG%20Sylveon%20Tech%20Sticker%20Collection%20high_quality.png`],
  ["sylveon-mini-tin", "Sylveon Mini Tin 2 Booster Pack", "Pokémon", "Cartes", 72.79, 25, `${C}images/Pok%C3%A9mon%20Sylveon%20Mini%20Tin%20high_quality.png`],
  ["rad-steam", "RAD Steam Digital Code", "Bandai Namco", "Jeu", 1.45, 160, `${C}RAD%20Steam%20Digital%20Code.png`],
  ["endless-space", "Endless Space Collection Steam Digital Code", "Sega", "Jeu", 1.99, 150, `${V}Endless%20Space%20Collection%20Steam%20Key%20GLOBAL.png`],
  ["escapists-2", "The Escapists 2 Steam Digital Code", "Team17", "Jeu", 4.49, 120, `${C}The%20Escapists%202%20Steam%20Digital%20Code.png`],
  ["dirt-rally", "DiRT Rally Steam Digital Code", "Codemasters", "Jeu", 5.49, 110, `${C}DiRT%20Rally%20Steam%20Digital%20Code.png`],
  ["simcity-4", "SimCity 4 Deluxe Edition Steam Digital Code", "EA", "Jeu", 6.79, 100, `${C}SimCity%204%20Deluxe%20Edition%20Steam%20Digital%20Code.png`],
  ["evil-within", "The Evil Within Steam Digital Code", "Bethesda", "Jeu", 7.99, 90, `${C}The%20Evil%20Within%20Steam%20Digital%20Code.png`],
  ["tomb-raider", "Shadow of the Tomb Raider Steam Digital Code", "Square Enix", "Jeu", 9.99, 80, `${C}Shadow%20of%20the%20Tomb%20Raider%20Steam%20Digital%20Code.png`],
  ["minecraft-dungeons", "Minecraft: Dungeons (PC) Microsoft Digital Code", "Microsoft", "Jeu", 11.99, 70, `${V}Minecraft%20Dungeons%20(PC)%20Microsoft%20Digital%20Code_low_quality.png`],
  ["minecraft-w10", "Minecraft: Windows 10 Edition", "Microsoft", "Jeu", 24.49, 55, `${C}Minecraft%20Windows%2010%20Edition%20Microsoft%20Digital%20Code.png`],
  ["game-pass-1m", "Xbox Game Pass Ultimate 1 mois", "Xbox", "Jeu", 24.82, 55, `${V}Xbox%20Game%20Pass%20Ultimate%201%20Month%20Xbox%20Live%20Digital%20Code.png`],
  ["gta-6-ps5", "GTA 6 PS5 PSN Digital Code", "Rockstar", "Jeu", 72.49, 25, `${C}GTA%206%20PS5%20PSN%20Digital%20Code%20(Standard%20Edition).png`],
  ["mcdonalds-sauce", "Nether Flame Sauce", "McDonald's", "Snack", 1, 180, `${C}images/McDonalds%20x%20Minecraft%20Nether%20Flame%20Sauce%20high_quality.png`],
  ["pepsi-bottle", "Pepsi-Cola Soda Bottle", "Pepsi", "Snack", 2.31, 160, `${C}Pepsi-Cola%20Soda%20Bottle.png`],
  ["jr-hamburger", "Jr. Hamburger", "McDonald's", "Snack", 2.99, 150, `${C}Jr.%20Hamburger%20high_quality.png`],
  ["canada-dry", "Canada Dry Ginger Ale", "7-Eleven", "Snack", 3, 150, `${C}Canada%20Dry%20Caffeine%20Free%20Ginger%20Ale%20Soda%20Bottle%20high_quality.png`],
  ["kraft-mac", "Kraft Mac & Cheese Deluxe Original Cheddar", "Kraft", "Snack", 6.49, 90, `${C}Kraft%20Mac%20%26%20Cheese%20Deluxe%20Original%20Cheddar%20Macaroni%20%26%20Cheese%20Box%20high_quality.png`],
  ["coal-bag", "Santa's Bag of Coal", "HypeDrop", "Goodies", 0.5, 200, `${C}images/Santa's%20Bag%20of%20Coal%20low_quality.png`],
  ["cup-pink", "Pink Plastic Glass", "HypeDrop", "Goodies", 1, 180, `${C}cup%20high_quality.png`],
  ["clothing-label", "Clothing Label", "Zegna", "Goodies", 1, 180, `${C}Clothing%20Label%20high_quality.png`],
  ["home-alone-dlc", "Home Alone Christmas Battle Plan (Digital Download)", "HypeDrop", "Goodies", 1.6, 140, `${C}Home%20Alone%20Christmas%20Battle%20Plan%20-%20Kevin%20McCallister%20Design%20(Digital%20Download).png`],
  ["glasses-care", "Glasses Care Package", "Zegna", "Accessoire", 30, 45, `${C}Glasses%20Care%20Package%20high_quality.png`],
  ["nerf-takedown", "Nerf Rival Takedown Blaster", "Supreme", "Goodies", 129.99, 15, `${V}Supreme%20Nerf%20Rival%20Takedown%20Blaster.png`],
  ["lego-minecraft", "LEGO x Minecraft Steve and Baby Panda", "LEGO", "Figurines", 24.99, 40, `${C}Lego%20x%20Minecraft%20Steve%20and%20Baby%20Panda%20high_quality.png`],
  ["jellycat-egg", "Jellycat Amuseables Eggetha Egg and Lance Soldier", "Jellycat", "Figurines", 34.99, 30, `${C}images/Jellycat%20Amuseables%20Eggetha%20Egg%20and%20Lance%20Soldier%20high_quality.png`],
  ["tank-top-black", "Scoop Neck Tank Top Black", "Zegna", "Vêtement", 230.99, 12, `${C}Scoop%20Neck%20Tank%20Top%20Black%20high_quality.png`],
  ["melange-sweater", "Mélange Sweater Brown", "Zegna", "Vêtement", 1564.49, 6, `${C}M%C3%A9lange%20Sweater%20Brown%20high_quality.png`],
];

/** Prix plancher d'un article pour entrer dans une box. */
export const MIN_BY_BOX: Record<string, number> = {
  "budget-comeback": 0, "lucky-off": 0, "rivals": 0,
  "take-a-flight": 1, "bland": 1, "simple-joys": 1,
  "home-alone": 2, "minecraft": 2,
  "setup-booster": 8, "snow": 25, "great-eggspectations": 60,
};
F_EOF

w prisma/seed-core.ts <<'F_EOF'
import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { PrismaClient } from "@prisma/client";
import { FILLER } from "../lib/filler";
import { EXTRA } from "../lib/catalogue-extra";
import { BOXES, ITEMS, MIN_BY_BOX } from "../lib/hypedrop-clone";
import { DEFAULT_WEIGHTS, rarityFor } from "../lib/pricing";

const IMG: Record<string, string[]> = {
  acc: ["1511499767150-a48a237f0083","1572635196237-14b3f281503f","1611591437281-460bfbe1220a","1599643478518-a784e5dc4c8f"],
  sac: ["1584917865442-de89df76afd3","1548036328-c9fa89d128fa","1594223274512-ad4803739b7c","1591561954557-26941169b49e"],
  montre: ["1523170335258-f5ed11844a49","1524805444758-089113d48a6d","1547996160-81dfa63595aa","1587836374828-4dbafa94cf0e"],
  basket: ["1542291026-7eec264c27ff","1600185365483-26d7a4cc7519","1595950653106-6c9ebd614d3a","1552346154-21d32810aba3"],
  pret: ["1539533018447-63fcce2678e3","1544022613-e87ca75a784a","1608063615781-e2ef8c73d114"],
  casquette: ["1588850561407-ed78c282e89b","1521369909029-2afed882baee"],
};

const hash = (pw: string) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};

type Row = [string, string, string, string, number, number, string | null];

function allRows(): Row[] {
  const seen = new Set<string>();
  const out: Row[] = [];
  const push = (r: Row) => {
    if (seen.has(r[0])) return;
    seen.add(r[0]);
    out.push(r);
  };
  for (const [slug, name, brand, cat, eur, stock, img] of ITEMS) push([slug, name, brand, cat, eur, stock, img]);
  for (const [slug, name, brand, cat, eur, stock] of EXTRA) push([slug, name, brand, cat, eur, stock, null]);
  for (const [slug, name, brand, cat, eur, stock] of FILLER) push([slug, name, brand, cat, eur, stock, null]);
  return out;
}

function picker() {
  let cursor = 0;
  return (slug: string, img: string | null) => {
    const own = localFile(slug);
    if (img) return JSON.stringify(own ? [own, img] : [img]);
    const pool = IMG.acc;
    const out = [0, 1, 2].map((i) => pool[(cursor + i) % pool.length]);
    cursor += 3;
    return JSON.stringify(own ? [own, ...out] : out);
  };
}

function localFile(slug: string) {
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    const rel = `/products/${slug}.${ext}`;
    if (fs.existsSync(path.join(process.cwd(), "public", rel))) return rel;
  }
  return null;
}

async function ensureBrands(prisma: PrismaClient, rows: Row[]) {
  const map = new Map<string, string>();
  for (const r of rows) {
    if (map.has(r[2])) continue;
    const b = await prisma.brand.upsert({ where: { name: r[2] }, update: {}, create: { name: r[2] } });
    map.set(r[2], b.id);
  }
  return map;
}

async function ensurePacks(prisma: PrismaClient) {
  const ids = new Map<string, string>();
  for (const b of BOXES) {
    const w = DEFAULT_WEIGHTS[b.tier.trim().toLowerCase()] ?? DEFAULT_WEIGHTS["entrée"];
    const p = await prisma.pack.upsert({
      where: { slug: b.slug },
      update: { name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w), active: true },
      create: { slug: b.slug, name: b.name, tier: b.tier, tagline: b.tagline, artKey: b.artKey, rtp: b.rtp, rarityWeights: JSON.stringify(w) },
    });
    ids.set(b.slug, p.id);
  }
  return ids;
}

async function ensureMembership(prisma: PrismaClient, rows: { slug: string; id: string; eur: number }[], packIds: Map<string, string>) {
  for (const box of BOXES) {
    const pid = packIds.get(box.slug);
    if (!pid) continue;
    const floor = MIN_BY_BOX[box.slug] ?? 0;
    for (const r of rows) {
      if (r.eur < floor) continue;
      await prisma.packItem.upsert({
        where: { packId_productId: { packId: pid, productId: r.id } },
        update: {},
        create: { packId: pid, productId: r.id, weight: 1 },
      });
    }
  }
}

/** Ajoute le catalogue complet sans toucher aux comptes ni aux commandes. */
export async function runTopUp(prisma: PrismaClient) {
  const rows = allRows();
  const brands = await ensureBrands(prisma, rows);
  const img = picker();
  const made: { slug: string; id: string; eur: number }[] = [];

  for (const [slug, name, brand, cat, eur, stock, url] of rows) {
    const imageKeys = img(slug, url);
    const p = await prisma.product.upsert({
      where: { slug },
      update: { name, category: cat, priceCents: Math.max(1, Math.round(eur * 100)), rarity: rarityFor(eur) },
      create: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.max(1, Math.round(eur * 100)), costCents: Math.max(1, Math.round(eur * 62)),
        stock, imageKeys, brandId: brands.get(brand)!,
      },
    });
    made.push({ slug, id: p.id, eur });
  }

  const packIds = await ensurePacks(prisma);
  await ensureMembership(prisma, made, packIds);
  return { products: made.length, packs: BOXES.length };
}

/** Reconstruction complète : efface tout et recrée. */
export async function runSeed(prisma: PrismaClient) {
  await prisma.shipment.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.item.deleteMany();
  await prisma.order.deleteMany();
  await prisma.packItem.deleteMany();
  await prisma.pack.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: { email: "admin@maison-rips.fr", name: "Bureau", passwordHash: hash("maison-rips"), role: "ADMIN", balanceCents: 500000 },
  });

  await prisma.user.create({
    data: {
      email: "client@maison-rips.fr", name: "Camille Aubert", passwordHash: hash("demonstration"), balanceCents: 60000,
      transactions: { create: { type: "CREDIT", amountCents: 60000, note: "Crédit de bienvenue" } },
    },
  });

  const rows = allRows();
  const brands = await ensureBrands(prisma, rows);
  const img = picker();
  const made: { slug: string; id: string; eur: number }[] = [];

  for (const [slug, name, brand, cat, eur, stock, url] of rows) {
    const p = await prisma.product.create({
      data: {
        slug, name, category: cat, condition: "Neuf", rarity: rarityFor(eur),
        priceCents: Math.max(1, Math.round(eur * 100)), costCents: Math.max(1, Math.round(eur * 62)),
        stock, imageKeys: img(slug, url), brandId: brands.get(brand)!,
      },
    });
    made.push({ slug, id: p.id, eur });
  }

  const packIds = await ensurePacks(prisma);
  await ensureMembership(prisma, made, packIds);

  for (const slug of ["melange-sweater", "gta-6-ps5", "nerf-takedown"]) {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (product) {
      await prisma.listing.create({
        data: { productId: product.id, sellerId: admin.id, priceCents: Math.round(product.priceCents * 0.88) },
      });
    }
  }

  return { products: made.length, packs: BOXES.length };
}
F_EOF

python3 - <<'PY'
import pathlib

p = pathlib.Path("app/actions.ts"); t = p.read_text()

if "hypedrop-clone" not in t:
    t = t.replace('import { runSeed } from "@/prisma/seed-core";',
                  'import { runSeed, runTopUp } from "@/prisma/seed-core";\nimport { BOXES, ITEMS, MIN_BY_BOX } from "@/lib/hypedrop-clone";', 1)

a = t.index("export async function topUpCatalogueAction")
b = t.index("export async function setPriceOverrideAction")

NEW = '''export async function seedCatalogueAction() {
  await logAdmin("catalogue", "chargement complet");
  const r = await runTopUp(prisma);
  revalidatePath("/", "layout");
  redirect(`/admin?seed=ok&p=${r.products}&k=${r.packs}`);
}

export async function topUpCatalogueAction() {
  await logAdmin("catalogue complété", "petites pièces");
  const r = await runTopUp(prisma);
  revalidatePath("/", "layout");
  redirect(`/admin?seed=ok&p=${r.products}&k=${r.packs}`);
}

export async function seedProductsOnlyAction() {
  await logAdmin("catalogue", "ajout de pièces");
  const r = await runTopUp(prisma);
  revalidatePath("/", "layout");
  redirect(`/admin/catalogue?import=${r.products}`);
}

'''

t = t[:a] + NEW + t[b:]
p.write_text(t)
print("  ✓ actions branchées sur le catalogue complet")
PY

python3 - <<'PY'
import pathlib
p = pathlib.Path("app/admin/page.tsx"); t = p.read_text()

t = t.replace("recomputeRarityAction, resetWeightsAction, seedAction",
              "recomputeRarityAction, resetWeightsAction, seedAction, seedCatalogueAction", 1)

old = '''        <div className="mt-2.5 flex flex-wrap gap-2">
          <form action={seedAction}><button className="btn btn-sm">Seeder si vide</button></form>
        <form action={seedProductsOnlyAction}><button className="btn btn-sm btn-ghost">Ajouter des pièces</button>
        <form action={recomputeRarityAction}><button className="btn btn-sm btn-ghost">Recalculer les raretés</button></form></form>
          <form action={seedAction}><input type="hidden" name="force" value="1" /><button className="btn btn-sm btn-ghost">Régénérer (écrase tout)</button></form>
        </div>'''

new = '''        <p className="mt-1 text-[11px] text-ink/45">{packs.length} boxes · {products.length} pièces au catalogue.</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <form action={seedCatalogueAction}><button className="btn btn-sm">Charger le catalogue complet</button></form>
          <form action={seedProductsOnlyAction}><button className="btn btn-sm btn-ghost">Ajouter les pièces manquantes</button></form>
          <form action={recomputeRarityAction}><button className="btn btn-sm btn-ghost">Recalculer les raretés</button></form>
          <form action={seedAction}><input type="hidden" name="force" value="1" /><button className="btn btn-sm btn-ghost">Régénérer (écrase tout)</button></form>
        </div>'''

if old in t:
    t = t.replace(old, new, 1)
    t = t.replace('<p className="mt-1 text-[11px] text-white/45">47 pièces et 5 paquets, plus les comptes admin et client.</p>', "", 1)
    print("  ✓ console réparée, bouton ajouté")
else:
    print("  ! bloc console introuvable — vérifie app/admin/page.tsx")
p.write_text(t)
PY

w lib/boxart.ts <<'F_EOF'
const CDN = "https://imgix.hypedrop.com/";

const BOX: Record<string, string> = {
  acc: "HypeDrop_GREAT-EGGSPECTATIONS.png",
  pret: "images/HypeDrop_Setup%20booster_Box_Design_Export.png",
  sac: "images/boxes/HypeDrop_SNOW.png",
  montre: "HypeDrop_Box_Bland_Export.png",
  default: "HypeDrop_Minecraft.png",
};

export function boxArt(key: string, w = 700) {
  if (key.startsWith("http")) return key;
  return `${CDN}${BOX[key] ?? BOX.default}?auto=format&w=${w}`;
}
F_EOF

python3 - <<'PY'
import pathlib
p = pathlib.Path("tailwind.config.ts"); t = p.read_text()
if "line10" in t:
    print("  = couleurs déjà présentes")
else:
    t = t.replace('        line: "rgba(21,18,26,0.10)",',
                  '        line: "rgba(21,18,26,0.10)",\n        line10: "rgba(21,18,26,0.10)",\n        line20: "rgba(21,18,26,0.20)",', 1)
    p.write_text(t); print("  ✓ couleurs line10 / line20")
PY

echo "── fichiers prêts"
  )
done

echo
echo "Terminé. Backup : $B"
echo "Relance : npm run build  puis  git add -A && git commit -m 'catalogue complet' && git push"