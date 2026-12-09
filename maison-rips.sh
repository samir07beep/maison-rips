#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────────────────
#  MAISON RIPS — générateur de projet (macOS)
#  Crée une application Next.js complète et l'initialise.
# ─────────────────────────────────────────────────────────────

ROOT="${1:-maison-rips}"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js est requis. Installe-le : https://nodejs.org (LTS) puis relance."; exit 1
fi
if [ "$(node -v | cut -c2-3)" -lt 20 ]; then
  echo "Node 20+ requis. Version détectée : $(node -v)"; exit 1
fi
[ -d "$ROOT" ] && { echo "Le dossier $ROOT existe déjà."; exit 1; }

mkdir -p "$ROOT" && cd "$ROOT"
echo "→ Génération dans $(pwd)"

w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }

# ═══════════════ CONFIG ═══════════════
w package.json <<'F_EOF'
{
  "name": "maison-rips",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && prisma db push --skip-generate && next build",
    "start": "next start",
    "lint": "next lint",
    "postinstall": "prisma generate",
    "db:push": "prisma db push",
    "db:seed": "tsx prisma/seed.ts",
    "setup": "npm install && prisma db push && npm run db:seed"
  },
  "dependencies": {
    "@prisma/client": "6.2.1",
    "clsx": "2.1.1",
    "framer-motion": "11.18.2",
    "next": "15.1.6",
    "react": "19.0.0",
    "react-dom": "19.0.0",
    "stripe": "17.5.0"
  },
  "devDependencies": {
    "@types/node": "22.10.7",
    "@types/react": "19.0.7",
    "@types/react-dom": "19.0.3",
    "autoprefixer": "10.4.20",
    "postcss": "8.5.1",
    "prisma": "6.2.1",
    "tailwindcss": "3.4.17",
    "tsx": "4.19.2",
    "typescript": "5.7.3"
  }
}
F_EOF

w tsconfig.json <<'F_EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
F_EOF

w next.config.ts <<'F_EOF'
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
F_EOF

w postcss.config.mjs <<'F_EOF'
export default { plugins: { tailwindcss: {}, autoprefixer: {} } };
F_EOF

w tailwind.config.ts <<'F_EOF'
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#F5F0E8",
        dim: "rgba(245,240,232,0.52)",
        bg: "#0A0908",
        gold: "#C9A961",
        gold2: "#EFDCB0",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
F_EOF

w .gitignore <<'F_EOF'
node_modules
.next
.env
.env.local
*.db
*.db-journal
.DS_Store
next-env.d.ts
.vercel
F_EOF

w .env.example <<'F_EOF'
# Base de données — SQLite en local. Sur Vercel : Postgres (Neon/Supabase) et passer
# le provider de prisma/schema.prisma à "postgresql".
DATABASE_URL="file:./dev.db"

# Secret de signature des sessions
AUTH_SECRET="remplace-moi-par-une-chaine-aleatoire-de-32-caracteres"

# Stripe (optionnel — sans clés, les recharges sont simulées)
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""

NEXT_PUBLIC_BASE_URL="http://localhost:3000"
F_EOF

cp .env.example .env

# ═══════════════ PRISMA ═══════════════
w prisma/schema.prisma <<'F_EOF'
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id           String        @id @default(cuid())
  email        String        @unique
  name         String
  passwordHash String
  role         String        @default("USER")
  balanceCents Int           @default(0)
  createdAt    DateTime      @default(now())
  items        Item[]
  orders       Order[]
  transactions Transaction[]
  listings     Listing[]
  shipments    Shipment[]
}

model Brand {
  id       String    @id @default(cuid())
  name     String    @unique
  products Product[]
}

model Product {
  id         String     @id @default(cuid())
  slug       String     @unique
  name       String
  category   String
  condition  String
  priceCents Int
  costCents  Int
  stock      Int        @default(0)
  imageKeys  String
  brandId    String
  brand      Brand      @relation(fields: [brandId], references: [id])
  packItems  PackItem[]
  items      Item[]
  listings   Listing[]
}

model Pack {
  id        String     @id @default(cuid())
  slug      String     @unique
  name      String
  tier      String
  tagline   String
  priceCents Int
  artKey    String
  active    Boolean    @default(true)
  items     PackItem[]
  orders    Order[]
}

model PackItem {
  id        String  @id @default(cuid())
  packId    String
  productId String
  weight    Float
  pack      Pack    @relation(fields: [packId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id])
  @@unique([packId, productId])
}

model Order {
  id         String   @id @default(cuid())
  userId     String
  packId     String
  productId  String?
  priceCents Int
  createdAt  DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id])
  pack       Pack     @relation(fields: [packId], references: [id])
}

model Item {
  id          String   @id @default(cuid())
  userId      String
  productId   String
  status      String   @default("KEPT")
  acquiredVia String   @default("PACK")
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id])
  product     Product  @relation(fields: [productId], references: [id])
}

model Listing {
  id         String   @id @default(cuid())
  productId  String
  sellerId   String
  priceCents Int
  createdAt  DateTime @default(now())
  product    Product  @relation(fields: [productId], references: [id])
  seller     User     @relation(fields: [sellerId], references: [id])
}

model Transaction {
  id          String   @id @default(cuid())
  userId      String
  type        String
  amountCents Int
  note        String
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id])
}

model Shipment {
  id        String   @id @default(cuid())
  userId    String
  itemId    String
  address   String
  status    String   @default("DEMANDE")
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id])
}
F_EOF

# ═══════════════ LIB ═══════════════
w lib/db.ts <<'F_EOF'
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["error"] : [] });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
F_EOF

w lib/auth.ts <<'F_EOF'
import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./db";

const SECRET = process.env.AUTH_SECRET || "dev-secret-change-me";
const COOKIE = "mr_session";

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(pw, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(test, "hex"));
}

const sign = (v: string) => crypto.createHmac("sha256", SECRET).update(v).digest("hex");

export async function createSession(userId: string) {
  const jar = await cookies();
  jar.set(COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function currentUser() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || sig !== sign(id)) return null;
  return prisma.user.findUnique({ where: { id } });
}

export async function requireUser() {
  const u = await currentUser();
  if (!u) throw new Error("UNAUTHENTICATED");
  return u;
}
F_EOF

w lib/format.ts <<'F_EOF'
export type Currency = "EUR" | "USD" | "CAD";

const RATES: Record<Currency, number> = { EUR: 1, USD: 1.09, CAD: 1.49 };
const LOCALES: Record<Currency, string> = { EUR: "fr-FR", USD: "en-US", CAD: "fr-CA" };

export function formatPrice(cents: number, currency: Currency = "EUR") {
  const value = (cents / 100) * RATES[currency];
  return new Intl.NumberFormat(LOCALES[currency], {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(d: Date) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(d);
}

export const STATUS_LABEL: Record<string, string> = {
  KEPT: "Conservé",
  LISTED: "En vente",
  SOLD: "Revendu",
  SHIPPING: "Expédition",
  PENDING: "En attente",
};
F_EOF

w lib/images.ts <<'F_EOF'
const BASE = "https://images.unsplash.com/photo-";

export const unsplash = (id: string, w = 900) =>
  `${BASE}${id}?auto=format&fit=crop&w=${w}&q=72`;

/**
 * Chaque produit stocke 3 identifiants photo en JSON.
 * Le composant ProductImage les essaie dans l'ordre : si une URL tombe,
 * il passe à la suivante, puis au monogramme de la maison.
 * Pour brancher un vrai flux produit (Farfetch, SSENSE), remplacer les
 * identifiants par les URL du flux dans prisma/seed.ts.
 */
export function candidates(imageKeys: string): string[] {
  try {
    const keys = JSON.parse(imageKeys) as string[];
    return keys.map((k) => (k.startsWith("http") ? k : unsplash(k)));
  } catch {
    return [];
  }
}

export const CATEGORY_FALLBACK: Record<string, string[]> = {
  Sacs: ["1584917865442-de89df76afd3", "1548036328-c9fa89d128fa"],
  Montres: ["1523170335258-f5ed11844a49", "1524805444758-089113d48a6d"],
  Baskets: ["1542291026-7eec264c27ff", "1600185365483-26d7a4cc7519"],
  Accessoires: ["1511499767150-a48a237f0083", "1572635196237-14b3f281503f"],
  "Prêt-à-porter": ["1539533018447-63fcce2678e3", "1544022613-e87ca75a784a"],
  Joaillerie: ["1611591437281-460bfbe1220a", "1599643478518-a784e5dc4c8f"],
};
F_EOF

w lib/allocation.ts <<'F_EOF'
import "server-only";
import { prisma } from "./db";

/**
 * Tirage pondéré côté serveur, dans une transaction.
 * Seules les lignes en stock participent. La ligne tirée est décrémentée
 * dans la même transaction : deux acheteurs ne peuvent pas obtenir
 * la dernière pièce.
 */
export async function allocate(packId: string) {
  return prisma.$transaction(async (tx) => {
    const lines = await tx.packItem.findMany({
      where: { packId, product: { stock: { gt: 0 } } },
      include: { product: true },
    });
    if (!lines.length) throw new Error("PACK_EMPTY");

    const total = lines.reduce((a, l) => a + l.weight, 0);
    let roll = Math.random() * total;
    let chosen = lines[lines.length - 1];

    for (const line of lines) {
      roll -= line.weight;
      if (roll <= 0) { chosen = line; break; }
    }

    const updated = await tx.product.updateMany({
      where: { id: chosen.productId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (updated.count === 0) throw new Error("RACE_RETRY");

    return chosen.product;
  });
}

export type PackOdds = {
  productId: string;
  name: string;
  brand: string;
  category: string;
  condition: string;
  priceCents: number;
  stock: number;
  probability: number;
};

export async function packOdds(packId: string) {
  const lines = await prisma.packItem.findMany({
    where: { packId },
    include: { product: { include: { brand: true } } },
  });
  const live = lines.filter((l) => l.product.stock > 0);
  const total = live.reduce((a, l) => a + l.weight, 0);

  const rows: PackOdds[] = lines.map((l) => ({
    productId: l.productId,
    name: l.product.name,
    brand: l.product.brand.name,
    category: l.product.category,
    condition: l.product.condition,
    priceCents: l.product.priceCents,
    stock: l.product.stock,
    probability: l.product.stock > 0 && total > 0 ? (l.weight / total) * 100 : 0,
  }));

  const expectedValueCents = total > 0
    ? live.reduce((a, l) => a + (l.weight / total) * l.product.priceCents, 0)
    : 0;

  return {
    rows: rows.sort((a, b) => b.priceCents - a.priceCents),
    expectedValueCents,
    liveOutcomes: live.length,
  };
}
F_EOF

w lib/currency.ts <<'F_EOF'
import { cookies } from "next/headers";
import type { Currency } from "./format";

export async function getCurrency(): Promise<Currency> {
  const v = (await cookies()).get("mr_cur")?.value;
  return v === "USD" || v === "CAD" ? v : "EUR";
}
F_EOF

echo "→ Fichiers de base écrits"

# ═══════════════ SEED ═══════════════
w prisma/seed.ts <<'F_EOF'
import { PrismaClient } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

const IMG: Record<string, string[]> = {
  sac: ["1584917865442-de89df76afd3","1548036328-c9fa89d128fa","1594223274512-ad4803739b7c","1591561954557-26941169b49e","1566150905458-1bf1fc113f0d","1601924994987-69e26d50dc26","1590874103328-eac38a683ce7"],
  montre: ["1523170335258-f5ed11844a49","1524805444758-089113d48a6d","1547996160-81dfa63595aa","1587836374828-4dbafa94cf0e","1612817288484-6f916006741a","1533139502658-0198f920d8e8"],
  basket: ["1542291026-7eec264c27ff","1600185365483-26d7a4cc7519","1595950653106-6c9ebd614d3a","1552346154-21d32810aba3","1594633312681-425c7b97ccd1","1608231387042-66d1773070a5"],
  acc: ["1511499767150-a48a237f0083","1572635196237-14b3f281503f","1611591437281-460bfbe1220a","1599643478518-a784e5dc4c8f","1522312346375-d1a52e2b99b3","1621072156002-e2fccdc0b176"],
  pret: ["1539533018447-63fcce2678e3","1544022613-e87ca75a784a","1608063615781-e2ef8c73d114"],
  casquette: ["1588850561407-ed78c282e89b","1521369909029-2afed882baee"],
};

let cursor = 0;
const imgs = (k: keyof typeof IMG) => {
  const pool = IMG[k];
  const out = [0, 1, 2].map((i) => pool[(cursor + i) % pool.length]);
  cursor += 3;
  return JSON.stringify(out);
};

const hash = (pw: string) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};

type Seed = [slug: string, name: string, brand: string, cat: string, eur: number, cond: string, pool: keyof typeof IMG, stock: number];

const PRODUCTS: Seed[] = [
  ["casquette-heritage86","Casquette Heritage86","Nike","Accessoires",30,"Neuf","casquette",40],
  ["casquette-trefoil","Casquette Trefoil","Adidas","Accessoires",28,"Neuf","casquette",38],
  ["tote-essentials","Tote Essentials","Nike","Accessoires",42,"Neuf","sac",30],
  ["samba-og","Samba OG","Adidas","Baskets",95,"Neuf","basket",26],
  ["dunk-low","Dunk Low Retro","Nike","Baskets",110,"Neuf","basket",24],
  ["air-max-1","Air Max 1 '86 OG","Nike","Baskets",150,"Neuf","basket",18],
  ["new-balance-990v6","990v6 Made in USA","New Balance","Baskets",190,"Neuf","basket",16],
  ["yeezy-350","Yeezy Boost 350 V2","Adidas","Baskets",220,"Neuf","basket",12],
  ["jordan-1","Air Jordan 1 Retro High OG","Jordan","Baskets",175,"Neuf","basket",14],
  ["triple-s","Triple S","Balenciaga","Baskets",1090,"Excellent état","basket",6],
  ["lunettes-symbole","Lunettes Symbole","Prada","Accessoires",410,"Neuf","acc",9],
  ["lunettes-diorsignature","Lunettes DiorSignature S1I","Dior","Accessoires",495,"Neuf","acc",7],
  ["lunettes-5480h","Lunettes 5480H Papillon","Chanel","Accessoires",620,"Neuf","acc",5],
  ["ceinture-marmont","Ceinture GG Marmont","Gucci","Accessoires",495,"Neuf","acc",9],
  ["ceinture-cassandre","Ceinture Cassandre","Saint Laurent","Accessoires",450,"Neuf","acc",8],
  ["echarpe-vintage-check","Écharpe Vintage Check cachemire","Burberry","Accessoires",465,"Neuf","acc",8],
  ["carre-90","Carré 90 soie","Hermès","Accessoires",475,"Excellent état","acc",6],
  ["zippy","Porte-monnaie Zippy","Louis Vuitton","Accessoires",800,"Neuf","acc",7],
  ["doudoune-cardere","Doudoune courte Cardere","Moncler","Prêt-à-porter",1950,"Neuf","pret",4],
  ["doudoune-maya","Doudoune Maya 70","Moncler","Prêt-à-porter",1760,"Neuf","pret",4],
  ["trench-kensington","Trench Kensington Heritage","Burberry","Prêt-à-porter",2460,"Neuf","pret",3],
  ["re-edition-2005","Re-Edition 2005 Re-Nylon","Prada","Sacs",1570,"Neuf","sac",5],
  ["ophidia-mini","Mini sac Ophidia GG","Gucci","Sacs",1230,"Neuf","sac",4],
  ["neverfull-mm","Neverfull MM Monogram","Louis Vuitton","Sacs",1930,"Neuf","sac",3],
  ["speedy-20","Speedy Bandoulière 20","Louis Vuitton","Sacs",2080,"Neuf","sac",3],
  ["marmont-small","Petit sac GG Marmont","Gucci","Sacs",2380,"Neuf","sac",2],
  ["kate-99","Sac chaîne Kate 99","Saint Laurent","Sacs",2560,"Neuf","sac",2],
  ["le-cagole","Le Cagole XS","Balenciaga","Sacs",2460,"Neuf","sac",2],
  ["horsebit-1955","Sac Horsebit 1955","Gucci","Sacs",3710,"Excellent état","sac",2],
  ["galleria","Galleria Saffiano Medium","Prada","Sacs",3990,"Excellent état","sac",2],
  ["saddle","Sac Saddle avec bandoulière","Dior","Sacs",4180,"Excellent état","sac",2],
  ["lady-dior-mini","Lady Dior Mini","Dior","Sacs",5800,"Excellent état","sac",1],
  ["chanel-19","Sac Chanel 19","Chanel","Sacs",7220,"Excellent état","sac",1],
  ["classic-flap","Classic Flap Medium agneau","Chanel","Sacs",10260,"Excellent état","sac",1],
  ["birkin-25","Birkin 25 Togo","Hermès","Sacs",9880,"Excellent état","sac",1],
  ["kelly-25","Kelly 25 Epsom","Hermès","Sacs",11300,"Excellent état","sac",1],
  ["keepall-50","Keepall Bandoulière 50","Louis Vuitton","Sacs",2040,"Excellent état","sac",2],
  ["tank-must","Tank Must Large acier","Cartier","Montres",2990,"Excellent état","montre",2],
  ["santos-medium","Santos de Cartier Medium","Cartier","Montres",7080,"Excellent état","montre",1],
  ["speedmaster","Speedmaster Moonwatch 3861","Omega","Montres",7410,"Excellent état","montre",1],
  ["seamaster","Seamaster Diver 300M","Omega","Montres",5990,"Excellent état","montre",1],
  ["carrera","Carrera Chronographe 42","TAG Heuer","Montres",6130,"Excellent état","montre",1],
  ["monaco","Monaco Calibre 11","TAG Heuer","Montres",7650,"Excellent état","montre",1],
  ["datejust-36","Datejust 36 126200","Rolex","Montres",8270,"Excellent état","montre",1],
  ["submariner","Submariner Date 126610LN","Rolex","Montres",9740,"Excellent état","montre",1],
  ["royal-oak","Royal Oak 15500ST","Audemars Piguet","Montres",27460,"Excellent état","montre",1],
  ["juste-un-clou","Bracelet Juste un Clou","Cartier","Joaillerie",7510,"Excellent état","acc",1],
];

const PACKS = [
  { slug:"essentiel", name:"L'Essentiel", tier:"Entrée", tagline:"L'introduction. Petite maroquinerie, casquettes et souliers d'entrée.", priceCents:4500, artKey:"acc",
    w:{ "casquette-heritage86":24,"casquette-trefoil":21,"tote-essentials":16,"samba-og":12,"dunk-low":10,"air-max-1":7,"new-balance-990v6":6,"yeezy-350":4,"jordan-1":3,"lunettes-symbole":1.2,"ceinture-marmont":0.9,"ceinture-cassandre":0.7,"echarpe-vintage-check":0.6,"zippy":0.25,"carre-90":0.15 } },
  { slug:"signature", name:"La Signature", tier:"Signature", tagline:"Le classique de la maison. Portefeuilles, ceintures, écharpes et outerwear.", priceCents:13900, artKey:"pret",
    w:{ "samba-og":26,"dunk-low":22,"air-max-1":18,"new-balance-990v6":14,"yeezy-350":11,"jordan-1":9,"zippy":6,"ceinture-marmont":5,"ceinture-cassandre":4,"echarpe-vintage-check":3.4,"lunettes-symbole":2.6,"carre-90":1.8,"lunettes-diorsignature":1.3,"lunettes-5480h":0.8,"doudoune-cardere":0.9,"ophidia-mini":0.5,"re-edition-2005":0.3,"marmont-small":0.2,"trench-kensington":0.12,"neverfull-mm":0.08 } },
  { slug:"icone", name:"L'Icône", tier:"Icône", tagline:"Là où la maison devient sérieuse. Sacs structurés, soie et acier.", priceCents:27900, artKey:"sac",
    w:{ "triple-s":9,"zippy":6,"ceinture-marmont":5,"ceinture-cassandre":4.5,"lunettes-diorsignature":3.5,"lunettes-5480h":2.5,"carre-90":2.5,"lunettes-symbole":2.5,"ophidia-mini":6,"re-edition-2005":4,"marmont-small":3,"neverfull-mm":2.6,"kate-99":2.2,"le-cagole":1.9,"speedy-20":1.5,"horsebit-1955":1.1,"keepall-50":1,"trench-kensington":1.4,"doudoune-maya":1.4,"doudoune-cardere":1.6,"tank-must":1,"speedmaster":0.35,"datejust-36":0.22,"submariner":0.13,"royal-oak":0.05,"lady-dior-mini":0.6,"galleria":0.6,"saddle":0.35,"chanel-19":0.2,"classic-flap":0.09,"birkin-25":0.05,"kelly-25":0.04,"santos-medium":0.18,"seamaster":0.2,"carrera":0.2,"monaco":0.14,"juste-un-clou":0.12 } },
  { slug:"elite", name:"L'Élite", tier:"Élite", tagline:"Haute horlogerie et sacs icônes. Des enveloppes qui comptent.", priceCents:55900, artKey:"montre",
    w:{ "trench-kensington":7,"doudoune-maya":7,"doudoune-cardere":7,"re-edition-2005":8,"ophidia-mini":7,"neverfull-mm":6,"speedy-20":5,"marmont-small":5,"kate-99":4.5,"le-cagole":4,"horsebit-1955":3.5,"keepall-50":3,"galleria":2.6,"saddle":2.2,"lady-dior-mini":1.6,"chanel-19":1.1,"classic-flap":0.6,"birkin-25":0.35,"kelly-25":0.28,"tank-must":5,"santos-medium":3,"speedmaster":2.6,"seamaster":2.2,"carrera":2,"monaco":1.4,"datejust-36":1.5,"submariner":0.9,"royal-oak":0.25,"juste-un-clou":2 } },
  { slug:"royale", name:"La Royale", tier:"Royale", tagline:"Le coffre. Birkin, Kelly, Royal Oak, Submariner — allocations à l'unité.", priceCents:139900, artKey:"montre",
    w:{ "galleria":9,"saddle":8,"lady-dior-mini":7,"chanel-19":5.5,"classic-flap":3.6,"birkin-25":2.4,"kelly-25":2,"horsebit-1955":7,"keepall-50":6,"juste-un-clou":5,"tank-must":6,"santos-medium":5,"speedmaster":4.4,"seamaster":3.6,"carrera":3.2,"monaco":2.4,"datejust-36":2.6,"submariner":1.6,"royal-oak":0.6 } },
];

async function main() {
  console.log("Nettoyage…");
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
    data: {
      email: "admin@maison-rips.fr",
      name: "Bureau",
      passwordHash: hash("maison-rips"),
      role: "ADMIN",
      balanceCents: 500000,
    },
  });

  const client = await prisma.user.create({
    data: {
      email: "client@maison-rips.fr",
      name: "Camille Aubert",
      passwordHash: hash("demonstration"),
      balanceCents: 60000,
      transactions: { create: { type: "CREDIT", amountCents: 60000, note: "Crédit de bienvenue" } },
    },
  });

  const brands = new Map<string, string>();
  for (const p of PRODUCTS) {
    if (!brands.has(p[2])) {
      const b = await prisma.brand.create({ data: { name: p[2] } });
      brands.set(p[2], b.id);
    }
  }

  const ids = new Map<string, string>();
  for (const [slug, name, brand, cat, eur, cond, pool, stock] of PRODUCTS) {
    const p = await prisma.product.create({
      data: {
        slug, name, category: cat, condition: cond,
        priceCents: Math.round(eur * 100),
        costCents: Math.round(eur * 100 * 0.62),
        stock, imageKeys: imgs(pool),
        brandId: brands.get(brand)!,
      },
    });
    ids.set(slug, p.id);
  }

  for (const pack of PACKS) {
    await prisma.pack.create({
      data: {
        slug: pack.slug, name: pack.name, tier: pack.tier, tagline: pack.tagline,
        priceCents: pack.priceCents, artKey: pack.artKey,
        items: { create: Object.entries(pack.w).map(([slug, weight]) => ({ productId: ids.get(slug)!, weight })) },
      },
    });
  }

  // Vitrine : quelques annonces de la maison
  const showcase = ["neverfull-mm", "lunettes-5480h", "tank-must"];
  for (const slug of showcase) {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (product) {
      await prisma.listing.create({
        data: { productId: product.id, sellerId: admin.id, priceCents: Math.round(product.priceCents * 0.88) },
      });
    }
  }

  console.log(`✓ ${PRODUCTS.length} pièces, ${PACKS.length} paquets.`);
  console.log("  Admin : admin@maison-rips.fr / maison-rips");
  console.log(`  Client : client@maison-rips.fr / demonstration`);
}

main().finally(() => prisma.$disconnect());
F_EOF

echo "→ Seed écrit"

# ═══════════════ STYLES ═══════════════
w app/globals.css <<'F_EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: dark; }

html { scroll-behavior: smooth; }

body {
  background:
    radial-gradient(900px 460px at 12% -6%, rgba(201,169,97,.13), transparent 62%),
    radial-gradient(700px 500px at 92% 4%, rgba(120,96,200,.10), transparent 60%),
    #0A0908;
  color: #F5F0E8;
  -webkit-font-smoothing: antialiased;
}

body::before {
  content: "";
  position: fixed; inset: 0; z-index: 0; pointer-events: none; opacity: .05;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
}

::selection { background: #C9A961; color: #0A0908; }

input, select, textarea {
  @apply w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-[13.5px] text-ink outline-none;
}
input:focus, select:focus, textarea:focus {
  @apply border-gold/55 ring-4 ring-gold/10;
}
input::placeholder, textarea::placeholder { @apply text-white/30; }

@layer components {
  .btn { @apply inline-flex items-center justify-center gap-2 rounded-full border border-gold2 bg-gold2 px-6 py-3.5 text-[9.5px] font-bold uppercase tracking-[.19em] text-bg transition hover:bg-gold hover:shadow-[0_10px_34px_-12px_rgba(201,169,97,.75)] active:scale-[.99]; }
  .btn-ghost { @apply border-white/20 bg-white/5 text-ink hover:bg-white/10; }
  .btn-sm { @apply px-4 py-2.5 text-[8.5px]; }
  .btn:disabled { @apply cursor-not-allowed opacity-35; }
  .label { @apply text-[9px] font-semibold uppercase tracking-[.26em] text-white/35; }
  .label-gold { @apply text-[9px] font-semibold uppercase tracking-[.26em] text-gold; }
  .card { @apply relative overflow-hidden rounded-2xl border border-white/10 bg-white/[.045]; }
  .pill { @apply inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[.16em] text-white/50; }
  .pill-gold { @apply border-gold/40 bg-gold/10 text-gold2; }
  .kv { @apply flex justify-between gap-4 border-b border-white/10 py-2.5 text-[12.5px] last:border-0; }
  .kv-k { @apply pt-0.5 text-[8.5px] font-semibold uppercase tracking-[.18em] text-white/30; }
  .h-display { @apply font-sans font-extrabold uppercase leading-[.92] tracking-[-.045em]; }
  .h-serif { @apply font-serif italic normal-case tracking-[-.02em]; }
}
F_EOF

# ═══════════════ COMPOSANTS ═══════════════
w components/ProductImage.tsx <<'F_EOF'
"use client";

import { useState } from "react";

export default function ProductImage({
  srcs, alt, brand, className = "",
}: { srcs: string[]; alt: string; brand: string; className?: string }) {
  const [i, setI] = useState(0);
  const dead = i >= srcs.length;

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-[#1C1917] to-[#0F0E0D] ${className}`}>
      {!dead && (
        <img
          src={srcs[i]}
          alt={alt}
          loading="lazy"
          onError={() => setI((v) => v + 1)}
          className="h-full w-full object-cover transition-transform duration-1000 hover:scale-105"
        />
      )}
      {dead && (
        <div className="absolute inset-0 grid place-items-center font-serif text-2xl italic text-gold/35">
          {brand.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
F_EOF

w components/ProductCard.tsx <<'F_EOF'
import Link from "next/link";
import ProductImage from "./ProductImage";
import { candidates } from "@/lib/images";
import { formatPrice, type Currency } from "@/lib/format";

type Props = {
  product: { slug: string; name: string; category: string; condition: string; priceCents: number; stock: number; imageKeys: string; brand: { name: string } };
  currency: Currency;
};

export default function ProductCard({ product, currency }: Props) {
  return (
    <Link href={`/produit/${product.slug}`} className="card group transition hover:-translate-y-1 hover:border-gold/40">
      <div className="relative">
        <ProductImage srcs={candidates(product.imageKeys)} alt={product.name} brand={product.brand.name} className="aspect-[4/5]" />
        <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[.16em] backdrop-blur">
          {product.brand.name}
        </span>
      </div>
      <div className="border-t border-white/10 p-3">
        <p className="label">{product.category} · {product.condition}</p>
        <p className="mt-1 text-[12px] font-medium">{product.name}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[12px] font-semibold">{formatPrice(product.priceCents, currency)}</span>
          <span className="label">{product.stock > 0 ? `${product.stock} restants` : "Épuisé"}</span>
        </div>
      </div>
    </Link>
  );
}
F_EOF

w components/Header.tsx <<'F_EOF'
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import CurrencySwitch from "./CurrencySwitch";
import { logoutAction } from "@/app/actions";

const NAV = [
  ["/", "Accueil"], ["/paquets", "Paquets"], ["/marche", "Marché"],
  ["/collection", "Collection"], ["/portefeuille", "Portefeuille"],
  ["/compte", "Compte"], ["/fonctionnement", "Fonctionnement"],
  ["/faq", "FAQ"], ["/maison", "Maison"], ["/admin", "Admin"],
];

export default async function Header() {
  const [user, currency] = await Promise.all([currentUser(), getCurrency()]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 rotate-45 place-items-center border border-gold/50 bg-gradient-to-br from-gold/25 to-transparent">
            <span className="-rotate-45 font-serif text-sm italic text-gold2">MR</span>
          </span>
          <span className="leading-none">
            <span className="block text-sm font-extrabold uppercase tracking-[.14em]">
              Maison<span className="text-gold">Rips</span>
            </span>
            <span className="mt-1 block text-[6.5px] uppercase tracking-[.34em] text-white/35">
              Maison de révélation
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/portefeuille" className="flex h-8 items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 text-[11px] font-semibold">
                <span className="text-[7.5px] uppercase tracking-[.18em] text-gold2/60">Solde</span>
                {formatPrice(user.balanceCents, currency)}
              </Link>
              <form action={logoutAction}>
                <button className="pill h-8">Sortir</button>
              </form>
            </>
          ) : (
            <Link href="/connexion" className="btn btn-sm">Connexion</Link>
          )}
          <CurrencySwitch current={currency} />
        </div>
      </div>

      <nav className="flex gap-1.5 overflow-x-auto border-t border-white/10 bg-black/20 px-4 py-2.5 [scrollbar-width:none]">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-full border border-transparent px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.16em] text-white/50 transition hover:bg-white/5 hover:text-ink">
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
F_EOF

w components/CurrencySwitch.tsx <<'F_EOF'
"use client";
import { setCurrencyAction } from "@/app/actions";

const OPTIONS = ["EUR", "USD", "CAD"] as const;

export default function CurrencySwitch({ current }: { current: string }) {
  return (
    <div className="flex rounded-full border border-white/20 p-0.5">
      {OPTIONS.map((c) => (
        <form key={c} action={setCurrencyAction}>
          <input type="hidden" name="currency" value={c} />
          <button
            className={`rounded-full px-2 py-1 text-[8px] font-bold tracking-[.1em] ${current === c ? "bg-gold2 text-bg" : "text-white/45"}`}
          >
            {c}
          </button>
        </form>
      ))}
    </div>
  );
}
F_EOF

w components/Footer.tsx <<'F_EOF'
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-white/10 bg-gradient-to-b from-transparent to-gold/[.045]">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-3">
        <div>
          <p className="max-w-xs text-[10.5px] leading-relaxed text-white/35">
            Une maison à enveloppes scellées pour la mode de créateur, l'horlogerie fine et les accessoires rares.
            Chaque allocation est séquencée côté serveur et publiée intégralement.
          </p>
          <p className="mt-4 text-3xl font-extrabold uppercase leading-[.9] tracking-[-.04em] text-white/10">
            Maison<br />Rips
          </p>
        </div>
        <div>
          <h5 className="label mb-2.5">Maison</h5>
          {[["/maison", "À propos"], ["/paquets", "Collections"], ["/marche", "Marché"], ["/faq", "FAQ"]].map(([h, l]) => (
            <Link key={h} href={h} className="block py-0.5 text-[11px] text-white/50 hover:text-gold">{l}</Link>
          ))}
        </div>
        <div>
          <h5 className="label mb-2.5">Compte</h5>
          {[["/compte", "Tableau de bord"], ["/portefeuille", "Portefeuille"], ["/collection", "Collection"], ["/contact", "Contact"], ["/admin", "Admin"]].map(([h, l]) => (
            <Link key={h} href={h} className="block py-0.5 text-[11px] text-white/50 hover:text-gold">{l}</Link>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t border-white/10 px-5 py-4 text-[8px] uppercase tracking-[.16em] text-white/30">
        <span>© 2026 Maison Rips — démonstration</span>
        <span>Prix indicatifs · vérifiés le 09/12/2026</span>
      </div>
    </footer>
  );
}
F_EOF

w components/PackCard.tsx <<'F_EOF'
import Link from "next/link";
import { formatPrice, type Currency } from "@/lib/format";
import { unsplash } from "@/lib/images";

type Props = {
  pack: { slug: string; name: string; tier: string; tagline: string; priceCents: number; artKey: string };
  minCents: number; maxCents: number; evCents: number; live: number; currency: Currency;
};

const ART: Record<string, string> = {
  sac: "1584917865442-de89df76afd3",
  montre: "1523170335258-f5ed11844a49",
  acc: "1511499767150-a48a237f0083",
  pret: "1539533018447-63fcce2678e3",
};

export default function PackCard({ pack, minCents, maxCents, evCents, live, currency }: Props) {
  return (
    <article className="group relative overflow-hidden rounded-[18px] border border-white/10 bg-gradient-to-b from-white/[.06] to-black/40 transition hover:-translate-y-1 hover:border-gold/50 hover:shadow-[0_30px_60px_-34px_rgba(0,0,0,1)]">
      <Link href={`/paquets/${pack.slug}`} className="relative grid aspect-[1/.86] place-items-center overflow-hidden">
        <img src={unsplash(ART[pack.artKey] ?? ART.acc)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55 saturate-75 transition duration-1000 group-hover:scale-105 group-hover:opacity-70" />
        <span className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/55 to-black/95" />
        <span className="relative z-10 px-3 text-center">
          <span className="block text-[19px] font-extrabold uppercase leading-none tracking-[.06em]">
            {pack.name.replace("L'", "").replace("La ", "")}
          </span>
          <span className="mt-1.5 block font-serif text-xs italic text-gold2">Collection {pack.tier.toLowerCase()}</span>
        </span>
        <span className="pill pill-gold absolute left-2.5 top-2.5 z-10">{pack.tier}</span>
      </Link>

      <div className="border-t border-white/10 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-base font-semibold">{formatPrice(pack.priceCents, currency)}</span>
          <span className="label">{live} lignes</span>
        </div>
        <p className="mt-1.5 text-[8.5px] uppercase tracking-[.1em] text-white/30">
          {formatPrice(minCents, currency)} – {formatPrice(maxCents, currency)} · VA {formatPrice(evCents, currency)}
        </p>
        <div className="mt-2.5 flex gap-1.5">
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm btn-ghost flex-1">Probabilités</Link>
          <Link href={`/paquets/${pack.slug}`} className="btn btn-sm flex-[1.3]">Ouvrir</Link>
        </div>
      </div>
    </article>
  );
}
F_EOF

w components/RevealStage.tsx <<'F_EOF'
"use client";

import { useEffect, useState } from "react";
import ProductImage from "./ProductImage";
import { claimAction } from "@/app/actions";
import { formatPrice } from "@/lib/format";

type Props = {
  orderId: string;
  packName: string;
  product: { name: string; brand: string; category: string; condition: string; priceCents: number; imageKeys: string };
  srcs: string[];
  packPriceCents: number;
  buybackCents: number;
  currency: string;
};

export default function RevealStage(p: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const a = setTimeout(() => setStep(1), 1400);
    const b = setTimeout(() => setStep(2), 2000);
    const c = setTimeout(() => setStep(3), 2700);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, []);

  const gain = p.product.priceCents >= p.packPriceCents;

  return (
    <div className="relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden px-5 py-14">
      <div className="pointer-events-none absolute left-1/2 top-[18%] h-72 w-72 -translate-x-1/2 rounded-full bg-gold/25 blur-[70px]" />
      <div className="pointer-events-none absolute right-[8%] bottom-[12%] h-52 w-52 rounded-full bg-[#8264DC]/20 blur-[70px]" />

      {step < 2 && (
        <div className={`relative z-10 text-center transition duration-700 ${step === 1 ? "scale-90 opacity-0" : ""}`}>
          <div className="relative mx-auto grid h-[196px] w-[150px] place-items-center rounded-[10px] border border-gold/60 bg-gradient-to-br from-gold/15 to-black/85 shadow-[0_30px_70px_-30px_#000,0_0_60px_-20px_rgba(201,169,97,.6)]">
            <span className="font-serif text-[13px] italic leading-relaxed tracking-[.1em] text-gold2">
              {p.packName}<br />Scellé
            </span>
            <span className="absolute -bottom-3.5 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-gold2 to-gold font-serif text-sm italic text-bg">MR</span>
          </div>
          <p className="label mt-8">{step === 0 ? "Rupture du sceau" : "Enveloppe ouverte"}</p>
        </div>
      )}

      {step >= 2 && (
        <div className="relative z-10 w-full max-w-[340px]">
          <div className={`mx-auto overflow-hidden rounded-[18px] border border-gold/50 bg-[#131110] shadow-[0_50px_90px_-40px_#000,0_0_70px_-26px_rgba(201,169,97,.6)] transition-all duration-1000 ${step === 3 ? "translate-y-0 opacity-100" : "translate-y-7 scale-[.9] opacity-0"}`}>
            <ProductImage srcs={p.srcs} alt={p.product.name} brand={p.product.brand} className="aspect-square" />
            <div className="border-t border-white/10 bg-gradient-to-b from-gold/[.09] to-transparent p-4 text-center">
              <p className="text-[8px] font-bold uppercase tracking-[.32em] text-gold">{p.product.brand}</p>
              <p className="mt-1.5 font-serif text-lg">{p.product.name}</p>
              <p className="mt-1 text-[10.5px] text-white/30">
                {p.product.category} · {p.product.condition} · estimé {formatPrice(p.product.priceCents, p.currency as never)}
              </p>
            </div>
          </div>

          {step === 3 && (
            <div className="mt-5 animate-[fadeUp_.5s_ease-out] text-center">
              <p className="label-gold">Vous avez reçu</p>
              <p className="mt-1 text-[27px] font-extrabold tracking-[-.04em]">{formatPrice(p.product.priceCents, p.currency as never)}</p>
              <p className="mt-1 text-[10.5px] text-white/30">
                {gain ? `Au-dessus du sceau de ${formatPrice(p.packPriceCents, p.currency as never)}` : `En dessous du sceau de ${formatPrice(p.packPriceCents, p.currency as never)}`}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  ["KEEP", "Conserver", ""],
                  ["SELL", `Revendre ${formatPrice(p.buybackCents, p.currency as never)}`, "btn-ghost"],
                  ["LIST", "Mettre en vente", "btn-ghost"],
                  ["SHIP", "Expédier", "btn-ghost"],
                ].map(([mode, label, cls]) => (
                  <form key={mode} action={claimAction}>
                    <input type="hidden" name="orderId" value={p.orderId} />
                    <input type="hidden" name="mode" value={mode} />
                    <button className={`btn btn-sm w-full ${cls}`}>{label}</button>
                  </form>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
F_EOF

echo "→ Composants écrits"

# ═══════════════ ACTIONS ═══════════════
w app/actions.ts <<'F_EOF'
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { allocate } from "@/lib/allocation";
import { createSession, currentUser, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";

const EUR = (c: number) => c;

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
    await tx.transaction.create({ data: { userId: user.id, type: "DEBIT", amountCents: pack.priceCents, note: `Sceau — ${pack.name}` } });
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
      prisma.shipment.create({ data: { userId: user.id, itemId: item.id, address: "Adresse au dossier" } }),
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
    data: { status: "EXPEDIE" },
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
F_EOF

echo "→ Actions serveur écrites"

# ═══════════════ LAYOUT & PAGES ═══════════════
w app/layout.tsx <<'F_EOF'
import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Maison Rips — Le luxe, dévoilé", template: "%s · Maison Rips" },
  description: "Découvrez des pièces de créateurs emblématiques, une révélation à la fois. Probabilités publiées, allocation serveur.",
  openGraph: { title: "Maison Rips", description: "Le luxe, dévoilé.", type: "website" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${serif.variable}`}>
      <body className="font-sans">
        <div className="relative z-10 flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
F_EOF

w app/page.tsx <<'F_EOF'
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import PackCard from "@/components/PackCard";
import ProductImage from "@/components/ProductImage";
import { candidates, unsplash } from "@/lib/images";

const HERO = ["1490481651871-ab68de25d43d", "1441986300917-64674bd600d8", "1483985988355-763728e1935b"];

export default async function Home() {
  const currency = await getCurrency();
  const [packs, featured, recent] = await Promise.all([
    prisma.pack.findMany({ where: { active: true }, take: 3 }),
    prisma.product.findMany({ where: { priceCents: { gt: 500000 } }, orderBy: { priceCents: "desc" }, take: 3, include: { brand: true } }),
    prisma.item.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { product: { include: { brand: true } }, user: true } }),
  ]);

  const enriched = await Promise.all(
    packs.map(async (p) => {
      const odds = await packOdds(p.id);
      const prices = odds.rows.map((r) => r.priceCents);
      return { pack: p, min: Math.min(...prices), max: Math.max(...prices), ev: odds.expectedValueCents, live: odds.liveOutcomes };
    })
  );

  return (
    <>
      <section className="relative flex min-h-[520px] items-end overflow-hidden">
        <ProductImage srcs={HERO.map((h) => unsplash(h, 1400))} alt="" brand="MR" className="absolute inset-0" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,9,8,.55),rgba(10,9,8,.18)_32%,rgba(10,9,8,.75)_74%,rgba(10,9,8,.99))]" />
        <div className="absolute right-4 top-4 z-10 flex flex-col items-end gap-2">
          <div className="card rounded-xl px-3 py-2 text-right backdrop-blur">
            <p className="text-sm font-extrabold">100 %</p>
            <p className="text-[7px] uppercase tracking-[.18em] text-white/35">Probabilités publiées</p>
          </div>
        </div>
        <div className="relative z-10 w-full px-5 pb-9 pt-8">
          <span className="pill pill-gold">Allocation d'hiver · 2026</span>
          <h1 className="h-display mt-3 text-[46px] sm:text-[58px]">
            Luxe.<span className="h-serif block text-gold2">Dévoilé.</span>
          </h1>
          <p className="mt-3 max-w-sm text-[12.5px] text-white/70">
            Découvrez des pièces de créateurs emblématiques. Une révélation à la fois.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/paquets" className="btn">Explorer les collections</Link>
            <Link href="/fonctionnement" className="btn btn-ghost">Comment ça marche</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <div className="mb-5 flex items-end justify-between border-b border-white/10 pb-3">
          <div>
            <p className="text-[8px] font-bold uppercase tracking-[.24em] text-gold">01 — Allocations scellées</p>
            <h2 className="h-display mt-1.5 text-2xl">Paquets <span className="h-serif">en vedette</span></h2>
          </div>
          <Link href="/paquets" className="label hover:text-gold">Tous les cinq</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {enriched.map((e) => (
            <PackCard key={e.pack.id} pack={e.pack} minCents={e.min} maxCents={e.max} evCents={e.ev} live={e.live} currency={currency} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <div className="mb-5 border-b border-white/10 pb-3">
          <p className="text-[8px] font-bold uppercase tracking-[.24em] text-gold">02 — Dernières révélations</p>
          <h2 className="h-display mt-1.5 text-2xl">Sorties du <span className="h-serif">coffre</span></h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {recent.map((it) => (
            <div key={it.id} className="card flex items-center gap-3 p-2.5">
              <ProductImage srcs={candidates(it.product.imageKeys)} alt={it.product.name} brand={it.product.brand.name} className="h-16 w-14 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="label">{it.user.name.split(" ")[0]} · {it.product.category}</p>
                <p className="mt-0.5 truncate text-[11px]">{it.product.name}</p>
                <p className="text-[11px] font-semibold text-gold">{formatPrice(it.product.priceCents, currency)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <div className="mb-5 border-b border-white/10 pb-3">
          <p className="text-[8px] font-bold uppercase tracking-[.24em] text-gold">03 — Plus hautes valeurs</p>
          <h2 className="h-display mt-1.5 text-2xl">Pièces <span className="h-serif">d'exception</span></h2>
        </div>
        {featured.map((p, i) => (
          <div key={p.id} className="flex items-center justify-between border-b border-white/10 py-3">
            <div className="flex items-center gap-3">
              <span className="w-5 text-[9px] font-bold text-gold">0{i + 1}</span>
              <div>
                <p className="text-[12.5px] font-medium">{p.brand.name} {p.name}</p>
                <p className="label">{p.category} · {p.condition}</p>
              </div>
            </div>
            <span className="text-[12.5px] font-semibold text-gold2">{formatPrice(p.priceCents, currency)}</span>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-5 py-11">
        <p className="label-gold mb-3">La mécanique</p>
        <h2 className="h-display mb-5 text-2xl">Quatre étapes, <span className="h-serif">entièrement publiées</span></h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["01", "Alimenter le portefeuille", "Carte ou virement. Solde tenu en EUR, USD ou CAD."],
            ["02", "Sceller une allocation", "Chaque paquet publie ses issues et leurs probabilités."],
            ["03", "Rompre le sceau", "Tirage serveur. Le stock décrémente dans la même transaction."],
            ["04", "Conserver, revendre, vendre, expédier", "Courrier assuré, ou crédit immédiat au taux de rachat annoncé."],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-5">
              <p className="label-gold">{n}</p>
              <p className="mt-2 text-sm font-semibold">{t}</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-white/35">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
F_EOF

w app/paquets/page.tsx <<'F_EOF'
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { packOdds } from "@/lib/allocation";
import PackCard from "@/components/PackCard";

export const metadata = { title: "Les paquets" };

export default async function PacksPage() {
  const currency = await getCurrency();
  const packs = await prisma.pack.findMany({ where: { active: true } });

  const enriched = await Promise.all(packs.map(async (p) => {
    const odds = await packOdds(p.id);
    const prices = odds.rows.map((r) => r.priceCents);
    return { pack: p, min: Math.min(...prices), max: Math.max(...prices), ev: odds.expectedValueCents, live: odds.liveOutcomes };
  }));

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <span className="pill pill-gold">Les allocations</span>
      <h1 className="h-display mt-3 text-3xl">Cinq paliers <span className="h-serif">scellés</span></h1>
      <p className="mt-2 max-w-xl text-[13px] text-white/50">
        Chaque palier publie l'intégralité de ses issues, la probabilité par ligne et le stock en direct.
        La valeur attendue est calculée à partir de ces chiffres, jamais affirmée.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {enriched.map((e) => (
          <PackCard key={e.pack.id} {...e} currency={currency} />
        ))}
      </div>

      <p className="mt-5 text-[10.5px] leading-relaxed text-white/30">
        Les prix des paquets sont fixés par la maison, sans lien direct avec les valeurs produits.
        Les prix produits sont des prix de détail indicatifs ou des comparables vérifiés, contrôlés le 09/12/2026.
      </p>
    </section>
  );
}
F_EOF

w app/paquets/[slug]/page.tsx <<'F_EOF'
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import { currentUser } from "@/lib/auth";
import { buyPackAction } from "@/app/actions";
import { unsplash } from "@/lib/images";

const ART: Record<string, string> = {
  sac: "1584917865442-de89df76afd3", montre: "1523170335258-f5ed11844a49",
  acc: "1511499767150-a48a237f0083", pret: "1539533018447-63fcce2678e3",
};

export default async function PackDetail({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { slug } = await params;
  const { erreur } = await searchParams;
  const [pack, currency, user] = await Promise.all([
    prisma.pack.findUnique({ where: { slug } }),
    getCurrency(),
    currentUser(),
  ]);
  if (!pack) notFound();

  const odds = await packOdds(pack.id);
  const prices = odds.rows.map((r) => r.priceCents);

  return (
    <>
      <section className="mx-auto max-w-6xl px-5 py-9">
        <Link href="/paquets" className="label hover:text-gold">← Toutes les allocations</Link>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[18px] border border-white/10">
            <img src={unsplash(ART[pack.artKey] ?? ART.acc)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" />
            <span className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/50 to-black/95" />
            <span className="relative z-10 text-center">
              <span className="block text-[22px] font-extrabold uppercase tracking-[.06em]">{pack.name}</span>
              <span className="mt-1 block font-serif text-xs italic text-gold2">{pack.tier}</span>
            </span>
          </div>

          <div>
            <span className="pill pill-gold">Collection {pack.tier}</span>
            <h1 className="h-display mt-3 text-3xl">{pack.name}</h1>
            <p className="mt-2 text-[13px] text-white/50">{pack.tagline}</p>
            <div className="mt-4">
              <div className="kv"><span className="kv-k">Prix</span><span className="font-semibold">{formatPrice(pack.priceCents, currency)}</span></div>
              <div className="kv"><span className="kv-k">Valeur attendue</span><span className="font-semibold text-gold">{formatPrice(odds.expectedValueCents, currency)}</span></div>
              <div className="kv"><span className="kv-k">Amplitude</span><span>{formatPrice(Math.min(...prices), currency)} – {formatPrice(Math.max(...prices), currency)}</span></div>
              <div className="kv"><span className="kv-k">Issues</span><span>{odds.liveOutcomes} en stock</span></div>
            </div>

            {erreur === "solde" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Solde insuffisant. <Link href="/portefeuille" className="underline">Recharger</Link>.</p>}
            {erreur === "epuise" && <p className="mt-3 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-[11px]">Allocation épuisée.</p>}

            <form action={buyPackAction} className="mt-4">
              <input type="hidden" name="slug" value={pack.slug} />
              {user ? (
                <button className="btn w-full">Ouvrir pour {formatPrice(pack.priceCents, currency)}</button>
              ) : (
                <Link href="/connexion" className="btn w-full">Se connecter pour ouvrir</Link>
              )}
            </form>
            <p className="mt-2 text-center text-[10px] text-white/30">Allocations définitives. Stock réservé côté serveur au tirage.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-12">
        <div className="mb-3 flex items-end justify-between border-b border-white/10 pb-2">
          <h2 className="h-display text-xl">Table <span className="h-serif">complète</span></h2>
          <span className="label">{odds.rows.length} lignes</span>
        </div>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
              <th className="py-2">Pièce</th><th>Valeur</th><th>Probabilité</th><th>Stock</th>
            </tr>
          </thead>
          <tbody>
            {odds.rows.map((r) => (
              <tr key={r.productId} className="border-b border-white/10">
                <td className="py-2">{r.brand} — {r.name}<div className="label">{r.category} · {r.condition}</div></td>
                <td className="font-semibold">{formatPrice(r.priceCents, currency)}</td>
                <td className="tabular-nums">{r.probability.toFixed(2)} %</td>
                <td className={`tabular-nums ${r.stock ? "" : "text-white/30"}`}>{r.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[10.5px] leading-relaxed text-white/30">
          Les probabilités sont des poids proportionnels sur les lignes en stock. Elles évoluent avec l'inventaire.
          Une ligne à zéro est ignorée, jamais retirée.
        </p>
      </section>
    </>
  );
}
F_EOF

w app/ouvrir/[id]/page.tsx <<'F_EOF'
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { candidates } from "@/lib/images";
import RevealStage from "@/components/RevealStage";

export default async function OpenPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/connexion");

  const order = await prisma.order.findUnique({ where: { id }, include: { pack: true } });
  if (!order || order.userId !== user.id || !order.productId) notFound();

  const product = await prisma.product.findUnique({ where: { id: order.productId }, include: { brand: true } });
  if (!product) notFound();

  const currency = await getCurrency();

  return (
    <RevealStage
      orderId={order.id}
      packName={order.pack.name}
      product={{ ...product, brand: product.brand.name }}
      srcs={candidates(product.imageKeys)}
      packPriceCents={order.priceCents}
      buybackCents={Math.round(product.priceCents * 0.62)}
      currency={currency}
    />
  );
}
F_EOF

w app/marche/page.tsx <<'F_EOF'
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { candidates } from "@/lib/images";
import { buyListingAction } from "@/app/actions";
import ProductImage from "@/components/ProductImage";

export const metadata = { title: "Le marché" };

export default async function MarketPage() {
  const currency = await getCurrency();
  const listings = await prisma.listing.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { include: { brand: true } }, seller: true },
  });

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <span className="pill pill-gold">Entre clients</span>
      <h1 className="h-display mt-3 text-3xl">Le <span className="h-serif">marché</span></h1>
      <p className="mt-2 max-w-xl text-[13px] text-white/50">
        Pièces libérées par d'autres clients. Chaque annonce porte son état et la valeur à laquelle elle a été tirée.
      </p>

      {listings.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-dashed border-white/20 p-10 text-center">
          <p className="font-serif text-xl">Aucune annonce en ligne</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <div key={l.id} className="card">
              <div className="relative">
                <ProductImage srcs={candidates(l.product.imageKeys)} alt={l.product.name} brand={l.product.brand.name} className="aspect-[4/5]" />
                <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[.16em] backdrop-blur">
                  {l.seller.name.split(" ")[0]}
                </span>
              </div>
              <div className="border-t border-white/10 p-3">
                <p className="label">{l.product.brand.name} · {l.product.condition}</p>
                <p className="mt-1 text-[12px] font-medium">{l.product.name}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-semibold">{formatPrice(l.priceCents, currency)}</span>
                  <span className="label">{l.product.category}</span>
                </div>
                <form action={buyListingAction} className="mt-2.5">
                  <input type="hidden" name="listingId" value={l.id} />
                  <button className="btn btn-sm w-full">Acheter</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
F_EOF

w app/produit/[slug]/page.tsx <<'F_EOF'
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { candidates } from "@/lib/images";
import { buyListingAction } from "@/app/actions";
import ProductImage from "@/components/ProductImage";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, currency] = await Promise.all([
    prisma.product.findUnique({ where: { slug }, include: { brand: true, listings: true } }),
    getCurrency(),
  ]);
  if (!product) notFound();

  const listing = product.listings[0];
  const tier = product.priceCents >= 700000 ? "Exception" : product.priceCents >= 250000 ? "Rare" : product.priceCents >= 70000 ? "Notable" : "Cœur";

  return (
    <section className="mx-auto max-w-6xl px-5 py-9">
      <Link href="/marche" className="label hover:text-gold">← Marché</Link>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="card">
          <ProductImage srcs={candidates(product.imageKeys)} alt={product.name} brand={product.brand.name} className="aspect-[4/5]" />
        </div>
        <div>
          <p className="label-gold">{product.brand.name}</p>
          <h1 className="h-display mt-2 text-2xl">{product.name}</h1>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="pill">{product.category}</span>
            <span className="pill">{product.condition}</span>
            <span className="pill pill-gold">{tier}</span>
          </div>

          <div className="mt-4">
            <div className="kv"><span className="kv-k">Valeur vérifiée</span><span className="font-semibold">{formatPrice(product.priceCents, currency)}</span></div>
            <div className="kv"><span className="kv-k">État</span><span>{product.condition}</span></div>
            <div className="kv"><span className="kv-k">Provenance</span><span>{product.condition === "Neuf" ? "Boutique · non porté" : "Propriétaire unique · documenté"}</span></div>
            <div className="kv"><span className="kv-k">Offre de rachat</span><span>{formatPrice(Math.round(product.priceCents * 0.62), currency)}</span></div>
          </div>

          <div className="mt-4">
            {listing ? (
              <form action={buyListingAction}>
                <input type="hidden" name="listingId" value={listing.id} />
                <button className="btn w-full">Acheter à {formatPrice(listing.priceCents, currency)}</button>
              </form>
            ) : (
              <p className="text-[11px] text-white/35">Aucune annonce active.</p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="pill pill-gold">Courrier assuré</span>
            <span className="pill pill-gold">Carte d'authenticité</span>
            <span className="pill">Retour 14 jours</span>
          </div>
        </div>
      </div>

      <div className="mt-8 border-t border-white/10 pt-6">
        <h2 className="h-display text-lg">Documentation</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            ["Rapport d'état", "Noté à la réception, photographié sous huit angles avant scellage."],
            ["Provenance", "Facture boutique ou trace de revente vérifiée, conservée avec le lot."],
            ["Authentification", "Numéro de série, quincaillerie et matière contrôlés avant libération."],
          ].map(([t, d]) => (
            <div key={t} className="card p-4">
              <p className="text-[12px] font-medium">{t}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-white/35">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
F_EOF

echo "→ Pages catalogue écrites"

# ═══════════════ ESPACE CLIENT ═══════════════
w app/collection/page.tsx <<'F_EOF'
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, STATUS_LABEL } from "@/lib/format";
import { candidates } from "@/lib/images";
import { itemAction } from "@/app/actions";
import ProductImage from "@/components/ProductImage";

export const metadata = { title: "Ma collection" };

export default async function CollectionPage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const currency = await getCurrency();

  const items = await prisma.item.findMany({
    where: { userId: user.id, status: { in: ["KEPT", "LISTED", "SHIPPING"] } },
    orderBy: { createdAt: "desc" },
    include: { product: { include: { brand: true } } },
  });

  const value = items.filter((i) => i.status !== "SHIPPING").reduce((a, i) => a + i.product.priceCents, 0);

  return (
    <section className="mx-auto max-w-6xl px-5 py-11">
      <div className="flex items-end justify-between">
        <div>
          <span className="pill pill-gold">Coffre privé</span>
          <h1 className="h-display mt-3 text-3xl">Ma <span className="h-serif">collection</span></h1>
          <p className="mt-1 text-[12px] text-white/40">{items.length} pièce(s) détenue(s)</p>
        </div>
        <div className="text-right">
          <p className="label">Valorisation</p>
          <p className="text-2xl font-extrabold tracking-[-.04em]">{formatPrice(value, currency)}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-7 rounded-2xl border border-dashed border-white/20 p-10 text-center">
          <p className="font-serif text-xl">Le coffre est vide</p>
          <Link href="/paquets" className="btn mt-4">Explorer les paquets</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.id} className="card">
              <div className="relative">
                <ProductImage srcs={candidates(it.product.imageKeys)} alt={it.product.name} brand={it.product.brand.name} className="aspect-[4/5]" />
                <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[.16em] backdrop-blur">
                  {STATUS_LABEL[it.status]}
                </span>
              </div>
              <div className="border-t border-white/10 p-3">
                <p className="label">{it.product.brand.name} · {it.product.condition}</p>
                <p className="mt-1 text-[12px] font-medium">{it.product.name}</p>
                <p className="mt-1 font-semibold">{formatPrice(it.product.priceCents, currency)}</p>

                {it.status === "KEPT" && (
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    <form action={itemAction}>
                      <input type="hidden" name="itemId" value={it.id} /><input type="hidden" name="mode" value="SELL" />
                      <button className="btn btn-sm btn-ghost w-full">Revendre</button>
                    </form>
                    <form action={itemAction}>
                      <input type="hidden" name="itemId" value={it.id} /><input type="hidden" name="mode" value="LIST" />
                      <button className="btn btn-sm btn-ghost w-full">Vendre</button>
                    </form>
                    <form action={itemAction} className="col-span-2">
                      <input type="hidden" name="itemId" value={it.id} /><input type="hidden" name="mode" value="SHIP" />
                      <button className="btn btn-sm btn-ghost w-full">Expédier</button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
F_EOF

w app/portefeuille/page.tsx <<'F_EOF'
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { depositAction } from "@/app/actions";

export const metadata = { title: "Portefeuille" };

export default async function WalletPage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const currency = await getCurrency();

  const tx = await prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 40 });

  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">Solde de la maison</span>
      <h1 className="mt-3 text-3xl font-extrabold tracking-[-.04em]">{formatPrice(user.balanceCents, currency)}</h1>
      <p className="mt-1 text-[12px] text-white/40">Disponible. Crédits de rachat versés instantanément.</p>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[100, 300, 750].map((a) => (
          <form key={a} action={depositAction}>
            <input type="hidden" name="amount" value={a} />
            <button className="card w-full p-4 text-left transition hover:border-gold/40">
              <p className="label">Recharger</p>
              <p className="mt-1 text-lg font-bold">{formatPrice(a * 100, currency)}</p>
            </button>
          </form>
        ))}
      </div>

      <form action={depositAction} className="card mt-3 p-4">
        <p className="label mb-2">Montant libre</p>
        <div className="flex gap-2">
          <input name="amount" type="number" min={10} placeholder="Montant" />
          <button className="btn">Ajouter</button>
        </div>
        <p className="mt-2 text-[10px] text-white/30">
          Processeur simulé. En production : Stripe Payment Intents avec 3DS.
        </p>
      </form>

      <div className="mt-8 border-t border-white/10 pt-5">
        <div className="mb-2 flex justify-between">
          <h2 className="h-display text-lg">Transactions</h2>
          <span className="label">{tx.length} lignes</span>
        </div>
        {tx.map((t) => (
          <div key={t.id} className="kv">
            <div>
              <p className="text-[12px]">{t.note}</p>
              <p className="label">{formatDate(t.createdAt)}</p>
            </div>
            <span className={t.type === "CREDIT" ? "text-emerald-400" : ""}>
              {t.type === "CREDIT" ? "+" : "−"}{formatPrice(t.amountCents, currency)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
F_EOF

w app/compte/page.tsx <<'F_EOF'
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate, STATUS_LABEL } from "@/lib/format";

export const metadata = { title: "Compte" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const currency = await getCurrency();

  const [items, shipments, tx] = await Promise.all([
    prisma.item.findMany({ where: { userId: user.id }, include: { product: true } }),
    prisma.shipment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { user: true } }),
    prisma.transaction.findMany({ where: { userId: user.id } }),
  ]);

  const spent = tx.filter((t) => t.type === "DEBIT" && t.note.startsWith("Sceau")).reduce((a, t) => a + t.amountCents, 0);
  const value = items.filter((i) => i.status !== "SOLD").reduce((a, i) => a + i.product.priceCents, 0);

  return (
    <section className="mx-auto max-w-4xl px-5 py-11">
      <span className="pill pill-gold">Compte</span>
      <h1 className="h-display mt-3 text-3xl">{user.name}</h1>
      <p className="mt-1 text-[12px] text-white/40">{user.email} · membre depuis {formatDate(user.createdAt)}</p>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {[["Solde", formatPrice(user.balanceCents, currency)], ["Sceaux", String(items.length)], ["Dépensé", formatPrice(spent, currency)]].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="label">{l}</p>
            <p className="mt-1 text-xl font-extrabold tracking-[-.04em]">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-3">
        <Link href="/collection" className="btn btn-ghost btn-sm">Collection</Link>
        <Link href="/portefeuille" className="btn btn-ghost btn-sm">Portefeuille</Link>
        <Link href="/marche" className="btn btn-ghost btn-sm">Marché</Link>
      </div>

      <div className="mt-8 border-t border-white/10 pt-5">
        <h2 className="h-display text-lg">Historique des sceaux</h2>
        {items.length === 0 ? <p className="mt-2 text-[11px] text-white/30">Aucun tirage.</p> : items.map((i) => (
          <div key={i.id} className="kv">
            <div>
              <p className="text-[12px]">{i.product.name}</p>
              <p className="label">{formatDate(i.createdAt)} · {STATUS_LABEL[i.status]}</p>
            </div>
            <span>{formatPrice(i.product.priceCents, currency)}</span>
          </div>
        ))}
      </div>

      <div className="mt-8 border-t border-white/10 pt-5">
        <h2 className="h-display text-lg">Expéditions</h2>
        {shipments.length === 0 ? <p className="mt-2 text-[11px] text-white/30">Aucune demande.</p> : shipments.map((s) => (
          <div key={s.id} className="kv">
            <div>
              <p className="text-[12px]">{s.address}</p>
              <p className="label">{formatDate(s.createdAt)}</p>
            </div>
            <span className="pill">{s.status}</span>
          </div>
        ))}
      </div>

      <div className="card mt-8 p-4">
        <p className="label-gold">Code de parrainage</p>
        <p className="mt-1 font-serif text-xl tracking-[.1em]">{user.name.split(" ")[0].toUpperCase()}{user.id.slice(-4).toUpperCase()}</p>
        <p className="mt-1 text-[10.5px] text-white/35">Chaque premier sceau complété crédite 25 € aux deux portefeuilles.</p>
      </div>

      <p className="mt-5 text-[10px] text-white/30">Valorisation du portefeuille : {formatPrice(value, currency)}</p>
    </section>
  );
}
F_EOF

w app/connexion/page.tsx <<'F_EOF'
import { loginAction, registerAction } from "@/app/actions";

export const metadata = { title: "Connexion" };

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;

  return (
    <section className="mx-auto max-w-sm px-5 py-14">
      <div className="text-center">
        <span className="pill pill-gold">Adhésion</span>
        <h1 className="h-display mt-3 text-2xl">Entrer dans la <span className="h-serif">maison</span></h1>
        <p className="mt-2 text-[12px] text-white/40">Un compte est requis pour sceller. 600 € de crédit de démonstration à l'inscription.</p>
      </div>

      {erreur && (
        <p className="mt-4 rounded-lg border border-red-400/30 bg-red-400/10 px-3 py-2 text-center text-[11px]">
          {erreur === "identifiants" ? "Identifiants incorrects." : erreur === "existe" ? "Cet email est déjà utilisé." : "Nom, email et mot de passe (8 caractères) requis."}
        </p>
      )}

      <form action={registerAction} className="card mt-5 space-y-2.5 p-5">
        <p className="label">Créer un compte</p>
        <input name="name" placeholder="Nom complet" autoComplete="name" />
        <input name="email" type="email" placeholder="vous@domaine.fr" autoComplete="email" />
        <input name="password" type="password" placeholder="Mot de passe (8+)" autoComplete="new-password" />
        <button className="btn w-full">Créer le compte</button>
      </form>

      <form action={loginAction} className="card mt-3 space-y-2.5 p-5">
        <p className="label">Déjà client</p>
        <input name="email" type="email" placeholder="vous@domaine.fr" autoComplete="email" />
        <input name="password" type="password" placeholder="Mot de passe" autoComplete="current-password" />
        <button className="btn btn-ghost w-full">Se connecter</button>
      </form>

      <p className="mt-4 text-center text-[10px] leading-relaxed text-white/30">
        Compte de démonstration : client@maison-rips.fr / demonstration
      </p>
    </section>
  );
}
F_EOF

echo "→ Espace client écrit"

# ═══════════════ CONTENU ═══════════════
w app/fonctionnement/page.tsx <<'F_EOF'
import Link from "next/link";

export const metadata = { title: "Fonctionnement" };

export default function HowPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">Mécanique</span>
      <h1 className="h-display mt-3 text-3xl">Rien de caché, rien de <span className="h-serif">retiré</span></h1>
      <p className="mt-2 text-[13px] leading-relaxed text-white/50">
        Une allocation scellée est un jeu de probabilités publié, attaché à un prix fixe. Le tirage s'exécute côté serveur
        contre le stock réel, et l'enregistrement est écrit avant que vous ne voyiez le résultat.
      </p>

      <div className="mt-6 space-y-2">
        {[
          ["Le tirage", "Chaque paquet stocke un poids par produit. À l'achat, les poids sont sommés sur les seules lignes en stock, une valeur aléatoire est tirée, et la ligne atteinte est décrémentée. Les lignes à zéro sont ignorées, jamais retirées."],
          ["Les probabilités publiées", "Chaque page de paquet liste toutes les issues, avec le pourcentage par ligne et le stock restant. Les pourcentages évoluent avec l'inventaire — c'est la distribution réelle."],
          ["La valeur attendue", "La VA est la moyenne pondérée des valeurs produits sur ces mêmes poids, recalculée à chaque chargement pour ne jamais diverger du tableau."],
          ["Quatre sorties", "Conserver, revendre au taux annoncé, mettre en vente, ou expédier en assuré. Chaque route écrit une transaction."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <p className="text-sm font-semibold">{t}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-white/35">{d}</p>
          </div>
        ))}
      </div>

      <h2 className="h-display mt-8 text-lg">Ce que nous ne promettons pas</h2>
      <p className="mt-2 text-[12px] leading-relaxed text-white/45">
        Un paquet n'est pas un produit d'investissement et aucun rendement n'est garanti. Les valeurs sont des prix
        de détail indicatifs ou des comparables vérifiés à la date affichée, pas des expertises. Les probabilités
        décrivent une probabilité, pas l'issue d'un sceau particulier.
      </p>

      <div className="mt-6 flex gap-2">
        <Link href="/paquets" className="btn">Explorer les paquets</Link>
        <Link href="/faq" className="btn btn-ghost">Lire la FAQ</Link>
      </div>
    </section>
  );
}
F_EOF

w app/faq/page.tsx <<'F_EOF'
import Link from "next/link";

export const metadata = { title: "FAQ" };

const QS: [string, string][] = [
  ["Les produits sont-ils réels ?", "Oui. Chaque ligne est une pièce nommée et vérifiable des maisons listées. Les photographies de cette démonstration sont des visuels éditoriaux sous licence, associés par catégorie ; la production se branche sur un flux produit par référence."],
  ["Comment les valeurs sont-elles fixées ?", "Prix de détail indicatifs des maisons, ou comparables de revente vérifiés, contrôlés à la date du pied de page. Ce ne sont pas des expertises."],
  ["Les probabilités sont-elles fixes ?", "Les poids sont fixés par la maison ; les pourcentages évoluent avec le stock. Les deux sont publiés intégralement."],
  ["Quel est le taux de rachat ?", "62 % de la valeur vérifiée, crédités instantanément. Configurable côté admin et annoncé avant la revente."],
  ["Deux clients peuvent-ils obtenir la dernière pièce ?", "Non. L'allocation est sérialisée côté serveur et le compteur décrémente dans la même transaction que le tirage."],
  ["Quels sont les délais d'expédition ?", "Courrier assuré, deux à quatre jours en France, cinq à huit à l'international. Signature requise, valeur déclarée."],
  ["Les pièces arrivent-elles authentifiées ?", "Chaque pièce part avec son rapport d'état et son dossier de provenance. Ce qui échoue à la réception n'est jamais scellé."],
  ["Quelles devises sont acceptées ?", "EUR par défaut, USD et CAD en affichage. Le règlement se fait en EUR."],
  ["Qu'est-ce qui n'est pas inclus ?", "Taxes et droits hors du pays de destination, et ce que la douane restreint."],
];

export default function FaqPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">Support</span>
      <h1 className="h-display mt-3 text-3xl">Questions</h1>
      <p className="mt-2 text-[13px] text-white/45">Les réponses que nous voudrions lire si nous achetions.</p>

      <div className="mt-5">
        {QS.map(([q, a]) => (
          <details key={q} className="group border-b border-white/10">
            <summary className="flex cursor-pointer list-none justify-between gap-4 py-3.5 text-[13px] font-medium">
              {q}<span className="text-gold group-open:hidden">+</span><span className="hidden text-gold group-open:block">–</span>
            </summary>
            <p className="pb-4 text-[12px] leading-relaxed text-white/45">{a}</p>
          </details>
        ))}
      </div>

      <div className="card mt-6 p-5">
        <p className="font-serif text-lg">Toujours sans réponse</p>
        <p className="mt-1 text-[11px] text-white/35">Le bureau répond sous un jour ouvré.</p>
        <Link href="/contact" className="btn btn-sm mt-3">Contacter le bureau</Link>
      </div>
    </section>
  );
}
F_EOF

w app/maison/page.tsx <<'F_EOF'
export const metadata = { title: "La maison" };

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-11">
      <span className="pill pill-gold">La maison</span>
      <h1 className="h-display mt-3 text-3xl">Une boutique avec une enveloppe <span className="h-serif">scellée</span></h1>
      <p className="mt-3 text-[13px] leading-relaxed text-white/50">
        Maison Rips est née d'une irritation : le commerce de l'inconnu cache généralement ses propres calculs.
        Nous avons gardé le frisson et publié l'arithmétique.
      </p>

      <div className="mt-6 grid grid-cols-3 gap-2">
        {[["Maisons", "19"], ["Lignes", "47"], ["Probabilités publiées", "100 %"]].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="label">{l}</p>
            <p className="mt-1 text-xl font-extrabold">{v}</p>
          </div>
        ))}
      </div>

      <p className="mt-6 text-[13px] leading-relaxed text-white/50">
        L'équipe de réception photographie et note chaque pièce avant son scellage dans un palier. Rien n'entre
        dans une allocation sans rapport d'état ni ligne de provenance. Quand le stock s'épuise, la ligne quitte
        l'ensemble et les probabilités se recalculent publiquement.
      </p>
      <p className="mt-3 text-[13px] leading-relaxed text-white/50">
        Nous ne sommes pas un marché d'inconnus et pas une loterie. Nous sommes une boutique qui vend dans le noir,
        et qui vous dit exactement ce qu'il y a dans le noir.
      </p>

      <h2 className="h-display mt-8 text-lg">Principes</h2>
      <div className="mt-3">
        {[
          ["Publier les calculs", "Probabilités, valeurs et stock sur chaque page, recalculés en direct."],
          ["Sérialiser le tirage", "Côté serveur, transaction unique, aucun override après achat."],
          ["Noter avant de sceller", "Photographies de réception et rapports d'état précèdent l'allocation."],
          ["Prix honnêtes", "Valeurs contrôlées et datées. Aucun chiffre de marché inventé."],
        ].map(([t, d]) => (
          <div key={t} className="kv">
            <span className="kv-k w-40 shrink-0">{t}</span>
            <span className="text-right text-[12px]">{d}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
F_EOF

w app/contact/page.tsx <<'F_EOF'
export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-md px-5 py-11">
      <span className="pill pill-gold">Le bureau</span>
      <h1 className="h-display mt-3 text-2xl">Contact</h1>
      <p className="mt-2 text-[12.5px] text-white/45">Allocations, expéditions et authentification. Réponse sous un jour ouvré.</p>

      <form className="card mt-5 space-y-2.5 p-5">
        <div><p className="label mb-1.5">Nom</p><input name="name" placeholder="Nom" /></div>
        <div><p className="label mb-1.5">Email</p><input name="email" type="email" placeholder="vous@domaine.fr" /></div>
        <div>
          <p className="label mb-1.5">Sujet</p>
          <select name="subject">
            <option>Question d'allocation</option><option>Expédition</option>
            <option>Authentification</option><option>Rachat</option><option>Autre</option>
          </select>
        </div>
        <div><p className="label mb-1.5">Message</p><textarea name="message" rows={4} placeholder="Comment le bureau peut-il aider ?" /></div>
        <button className="btn w-full">Envoyer</button>
      </form>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="card p-4"><p className="label">Bureau</p><p className="mt-1 text-[12px]">bureau@maison-rips.fr</p></div>
        <div className="card p-4"><p className="label">Horaires</p><p className="mt-1 text-[12px]">Lun–Sam, 9h–18h</p></div>
      </div>
    </section>
  );
}
F_EOF

echo "→ Pages de contenu écrites"

# ═══════════════ ADMIN ═══════════════
w app/admin/page.tsx <<'F_EOF'
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { formatPrice, formatDate } from "@/lib/format";
import { packOdds } from "@/lib/allocation";
import { dispatchAction, updatePackAction, updateStockAction } from "@/app/actions";

export const metadata = { title: "Console" };

export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  if (user.role !== "ADMIN") {
    return (
      <section className="mx-auto max-w-md px-5 py-16 text-center">
        <span className="pill pill-gold">Personnel</span>
        <h1 className="h-display mt-3 text-2xl">Accès refusé</h1>
        <p className="mt-2 text-[12px] text-white/40">
          Connectez-vous avec le compte administrateur :<br />admin@maison-rips.fr / maison-rips
        </p>
        <Link href="/connexion" className="btn mt-4">Changer de compte</Link>
      </section>
    );
  }

  const currency = await getCurrency();
  const [packs, products, shipments, tx, items] = await Promise.all([
    prisma.pack.findMany({ orderBy: { priceCents: "asc" } }),
    prisma.product.findMany({ include: { brand: true }, orderBy: { priceCents: "desc" } }),
    prisma.shipment.findMany({ orderBy: { createdAt: "desc" }, include: { user: true } }),
    prisma.transaction.findMany(),
    prisma.item.findMany(),
  ]);

  const revenue = tx.filter((t) => t.type === "DEBIT" && t.note.startsWith("Sceau")).reduce((a, t) => a + t.amountCents, 0);
  const buyback = tx.filter((t) => t.type === "CREDIT" && t.note.startsWith("Rachat")).reduce((a, t) => a + t.amountCents, 0);

  const oddsByPack = await Promise.all(packs.map((p) => packOdds(p.id)));

  return (
    <section className="mx-auto max-w-5xl px-5 py-10">
      <span className="pill pill-gold">Exploitation</span>
      <h1 className="h-display mt-3 text-2xl">Console</h1>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[["Chiffre d'affaires", formatPrice(revenue, currency)], ["Rachats payés", formatPrice(buyback, currency)], ["Tirages", String(items.length)]].map(([l, v]) => (
          <div key={l} className="card p-4"><p className="label">{l}</p><p className="mt-1 text-lg font-extrabold">{v}</p></div>
        ))}
      </div>
      <div className="kv mt-3"><span className="kv-k">Marge brute estimée</span><span className="font-semibold">{formatPrice(revenue - buyback, currency)}</span></div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Allocations</h2>
      <div className="mt-3 space-y-2">
        {packs.map((p, idx) => {
          const odds = oddsByPack[idx];
          const prices = odds.rows.map((r) => r.priceCents);
          return (
            <div key={p.id} className="rounded-xl border border-gold/25 bg-gold/[.045] p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="label-gold">{p.tier}</p>
                  <p className="font-semibold">{p.name}</p>
                </div>
                <div className="text-right text-[11px]">
                  <p className="label">VA / prix</p>
                  <p>{formatPrice(odds.expectedValueCents, currency)} / {formatPrice(p.priceCents, currency)}</p>
                </div>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-gold" style={{ width: `${Math.min(100, (odds.expectedValueCents / p.priceCents) * 50)}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] text-white/35">
                VA pondérée à {((odds.expectedValueCents / p.priceCents) * 100).toFixed(0)} % du prix · amplitude {formatPrice(Math.min(...prices), currency)} – {formatPrice(Math.max(...prices), currency)}
              </p>
              <form action={updatePackAction} className="mt-2 flex gap-2">
                <input type="hidden" name="packId" value={p.id} />
                <input name="price" type="number" step="0.01" defaultValue={(p.priceCents / 100).toFixed(2)} className="max-w-[130px]" />
                <button className="btn btn-sm btn-ghost">Mettre à jour le prix</button>
              </form>
            </div>
          );
        })}
      </div>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Inventaire</h2>
      <table className="mt-2 w-full border-collapse text-[11px]">
        <thead><tr className="border-b border-white/20 text-left text-[7.5px] uppercase tracking-[.18em] text-white/30">
          <th className="py-2">Pièce</th><th>Valeur</th><th>Stock</th><th /></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b border-white/10">
              <td className="py-1.5">{p.brand.name} — {p.name}</td>
              <td>{formatPrice(p.priceCents, currency)}</td>
              <td className="w-14">
                <form action={updateStockAction} id={`s-${p.id}`} className="flex gap-1">
                  <input type="hidden" name="productId" value={p.id} />
                  <input name="stock" type="number" defaultValue={p.stock} className="px-2 py-1" />
                </form>
              </td>
              <td><button form={`s-${p.id}`} className="btn btn-sm btn-ghost">OK</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="h-display mt-8 border-b border-white/10 pb-2 text-lg">Expéditions</h2>
      {shipments.length === 0 ? <p className="mt-2 text-[11px] text-white/30">File vide.</p> : shipments.map((s) => (
        <div key={s.id} className="kv">
          <div><p className="text-[12px]">{s.address}</p><p className="label">{s.user.email} · {formatDate(s.createdAt)}</p></div>
          {s.status === "DEMANDE" ? (
            <form action={dispatchAction}>
              <input type="hidden" name="shipmentId" value={s.id} />
              <button className="btn btn-sm">Expédier</button>
            </form>
          ) : <span className="pill pill-gold">{s.status}</span>}
        </div>
      ))}
    </section>
  );
}
F_EOF

echo "→ Console admin écrite"

# ═══════════════ README ═══════════════
w README.md <<'F_EOF'
# Maison Rips

Plateforme de paquets mystère de luxe — Next.js 15, TypeScript, Tailwind, Prisma, Stripe (optionnel).

## Démarrage

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev