#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
cd "$ROOT"

echo "── 1. champ de prix"
python3 - <<'PY'
import pathlib, sys
p = pathlib.Path("prisma/schema.prisma"); t = p.read_text()
if "priceOverrideCents" in t:
    print("  = champ présent")
else:
    t = t.replace('  rtp           Float      @default(0.6)\n',
                  '  rtp           Float      @default(0.6)\n  priceOverrideCents Int?\n', 1)
    p.write_text(t); print("  ✓ champ ajouté")
if "priceOverrideCents" not in pathlib.Path("prisma/schema.prisma").read_text():
    sys.exit("  ✗ échec")
PY

echo "── 2. client Prisma"
npx prisma generate >/dev/null && echo "  ✓ généré"

echo "── 3. variables"
[ -f .env.production ] || vercel env pull .env.production --environment=production --yes >/dev/null
set -a; source .env.production; set +a
echo "  ✓ DATABASE_URL chargée"

echo "── 4. état réel des prix"
cat > scripts/price-report.mjs <<'F_EOF'
import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const packs = await p.pack.findMany({ orderBy: { tier: "asc" } });
for (const pk of packs) {
  const lines = await p.packItem.findMany({ where: { packId: pk.id }, include: { product: true } });
  const live = lines.filter((l) => l.product.stock > 0);
  let w = {};
  try { w = JSON.parse(pk.rarityWeights); } catch {}
  const counts = {};
  for (const l of live) counts[l.product.rarity] = (counts[l.product.rarity] ?? 0) + 1;
  const weights = live.map((l) => (w[l.product.rarity] ? w[l.product.rarity] / counts[l.product.rarity] : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  const ev = total > 0 ? live.reduce((a, l, i) => a + (weights[i] / total) * l.product.priceCents, 0) : 0;
  const auto = Math.max(500, Math.round((ev / (pk.rtp || 0.6)) / 500) * 500);
  const effective = pk.priceOverrideCents ?? auto;
  console.log(`${pk.tier.padEnd(10)} rtp=${(pk.rtp * 100).toFixed(0)}% override=${pk.priceOverrideCents ?? "—"} auto=${(auto / 100).toFixed(0)}€ FACTURÉ=${(effective / 100).toFixed(0)}€ poids=${total.toFixed(2)}`);
}
await p.$disconnect();
F_EOF
node scripts/price-report.mjs

echo
echo "── 5. images produit"
cat > scripts/fetch-product-images.mjs <<'F_EOF'
import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const OUT = path.join(process.cwd(), "public", "products");
const REPORT = path.join(process.cwd(), "prisma", "images.report.json");

const DOMAIN = {
  Nike: "nike.com", Adidas: "adidas.com", "New Balance": "newbalance.com", Jordan: "nike.com",
  Balenciaga: "balenciaga.com", Prada: "prada.com", Dior: "dior.com", Chanel: "chanel.com",
  Gucci: "gucci.com", "Saint Laurent": "ysl.com", Burberry: "burberry.com", Hermès: "hermes.com",
  "Louis Vuitton": "louisvuitton.com", Moncler: "moncler.com", Cartier: "cartier.com",
  Omega: "omegawatches.com", "TAG Heuer": "tagheuer.com", Rolex: "rolex.com",
  "Audemars Piguet": "audemarspiguet.com", "Patek Philippe": "patek.com", Tissot: "tissotwatches.com",
  Seiko: "seikowatches.com", Casio: "casio.com", "Van Cleef & Arpels": "vancleefarpels.com",
  "Tiffany & Co.": "tiffany.com", Coach: "coach.com", Celine: "celine.com",
  "Ray-Ban": "ray-ban.com", Carhartt: "carhartt.com", "New Era": "newera.com",
  Salomon: "salomon.com", "Max Mara": "maxmara.com", Lacoste: "lacoste.com",
  "Ralph Lauren": "ralphlauren.com",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,image/*,*/*", "accept-language": "fr-FR,fr;q=0.9,en;q=0.8" }, redirect: "follow" });
      if (r.ok) return r;
      if (r.status === 404) return null;
    } catch {}
    await sleep(600 * (i + 1));
  }
  return null;
}

const ddg = (h) => { const m = h.match(/[?&]uddg=([^&]+)/); return m ? decodeURIComponent(m[1]) : h; };

async function findPdp(brand, name) {
  const domain = DOMAIN[brand];
  if (!domain) return null;
  const r = await get(`https://duckduckgo.com/html/?q=${encodeURIComponent(`${brand} ${name} site:${domain}`)}`);
  if (!r) return null;
  const html = await r.text();
  const hit = [...html.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]+)"/g)]
    .map((m) => ddg(m[1])).filter((u) => u.includes(domain))[0];
  return hit ?? null;
}

async function findImage(pdp) {
  const r = await get(pdp);
  if (!r) return null;
  const html = await r.text();
  for (const p of [/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
                   /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
                   /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i]) {
    const m = html.match(p);
    if (m) return m[1].replace(/&amp;/g, "&");
  }
  return null;
}

async function save(url, slug) {
  const r = await get(url);
  if (!r) return null;
  const type = r.headers.get("content-type") || "";
  if (!type.startsWith("image/")) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 8000) return null;
  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  await fs.writeFile(path.join(OUT, `${slug}.${ext}`), buf);
  return `/products/${slug}.${ext}`;
}

const prisma = new PrismaClient();
const products = await prisma.product.findMany({ include: { brand: true } });
await prisma.$disconnect();
await fs.mkdir(OUT, { recursive: true });

const force = process.argv.includes("--force");
const report = { ok: [], failed: [] };
const have = new Set(await fs.readdir(OUT));

for (const p of products) {
  if (!force && [...have].some((f) => f.startsWith(`${p.slug}.`))) { report.ok.push(p.slug); continue; }
  const pdp = await findPdp(p.brand.name, p.name);
  if (!pdp) { report.failed.push({ slug: p.slug, reason: "page introuvable" }); console.log("✗", p.slug); await sleep(350); continue; }
  const img = await findImage(pdp);
  if (!img) { report.failed.push({ slug: p.slug, reason: "og:image absente", pdp }); console.log("✗", p.slug); await sleep(350); continue; }
  const saved = await save(img, p.slug);
  if (!saved) { report.failed.push({ slug: p.slug, reason: "téléchargement refusé" }); console.log("✗", p.slug); await sleep(350); continue; }
  report.ok.push(p.slug); console.log("✓", p.slug);
  await sleep(350);
}

await fs.writeFile(REPORT, JSON.stringify(report, null, 2));
console.log(`\n${report.ok.length} ok · ${report.failed.length} échecs`);
F_EOF

node scripts/fetch-product-images.mjs

[ -d maison-rips/public ] && cp -R public/products maison-rips/public/ 2>/dev/null && echo "  ✓ images copiées vers maison-rips"

echo
echo "── 6. rappel"
echo "  Régénère les imageKeys en base :  npx tsx prisma/seed-if-empty.ts  ne suffit pas,"
echo "  utilise le bouton « Régénérer » sur /admin, ou :"
echo "  npx tsx -e 'import{PrismaClient}from\"@prisma/client\";import{readdirSync}from\"fs\";const p=new PrismaClient();(async()=>{for(const f of readdirSync(\"public/products\")){const s=f.split(\".\")[0];await p.product.updateMany({where:{slug:s},data:{imageKeys:JSON.stringify([\"/products/\"+f])}})}})().finally(()=>p.\$disconnect())'"