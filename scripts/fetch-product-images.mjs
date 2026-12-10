import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const OUT = path.join(process.cwd(), "public", "products");
const REPORT = path.join(process.cwd(), "prisma", "images.report.json");
const OVERRIDE = path.join(process.cwd(), "prisma", "images.override.json");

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
  "Pokémon": "pokemon.com",
  Magic: "magic.wizards.com",
  "Bandai Namco": "bandainamcoent.com",
  Sega: "sega.com",
  Team17: "team17.com",
  Codemasters: "ea.com",
  EA: "ea.com",
  Bethesda: "bethesda.net",
  "Square Enix": "square-enix-games.com",
  Microsoft: "microsoft.com",
  Xbox: "xbox.com",
  Rockstar: "rockstargames.com",
  "McDonald's": "mcdonalds.com",
  Pepsi: "pepsi.com",
  "7-Eleven": "7-eleven.com",
  Kraft: "kraftheinz.com",
  LEGO: "lego.com",
  Jellycat: "jellycat.com",
  Supreme: "supremenewyork.com",
  Zegna: "zegna.com",
  "Logitech G": "logitechg.com",
  PlayStation: "playstation.com",
  HypeDrop: "hypedrop.com",
};

const STOP = new Set(["the","and","de","la","le","les","des","du","en","avec","pour","sac","lot","mini","new","air"]);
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
const tokens = (name) => name.toLowerCase().split(/[^a-zà-ÿ0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));

async function findPdp(brand, name) {
  const domain = DOMAIN[brand];
  if (!domain) return null;
  const r = await get(`https://duckduckgo.com/html/?q=${encodeURIComponent(`${brand} ${name} site:${domain}`)}`);
  if (!r) return null;
  const html = await r.text();
  const tk = tokens(name);
  const hits = [...html.matchAll(/<a[^>]+class="result__a"[^>]+href="([^"]+)"/g)]
    .map((m) => ddg(m[1]))
    .filter((u) => u.includes(domain))
    .filter((u) => { const low = u.toLowerCase(); return tk.some((w) => low.includes(w)); });
  return hits[0] ?? null;
}

async function findImage(pdp, name) {
  const r = await get(pdp);
  if (!r) return null;
  const html = await r.text();
  const tk = tokens(name);
  const titleOk = tk.some((w) => html.toLowerCase().includes(w));
  if (!titleOk) return null;
  for (const p of [/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
                   /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
                   /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i]) {
    const m = html.match(p);
    if (!m) continue;
    const url = m[1].replace(/&amp;/g, "&");
    if (/logo|sprite|placeholder|\.svg/i.test(url)) continue;
    return url;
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

let overrides = {};
try { overrides = JSON.parse(await fs.readFile(OVERRIDE, "utf8")); } catch {}

function runtimeDatabaseUrl() {
  const raw = process.env.DATABASE_POOL_URL || process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!raw || !raw.startsWith("postgres")) return raw;
  const url = new URL(raw);
  if (!url.searchParams.has("connection_limit")) url.searchParams.set("connection_limit", "1");
  if (!url.searchParams.has("pool_timeout")) url.searchParams.set("pool_timeout", "20");
  if (process.env.DATABASE_POOLER_PGBOUNCER === "true" && !url.searchParams.has("pgbouncer")) {
    url.searchParams.set("pgbouncer", "true");
  }
  return url.toString();
}

const prisma = new PrismaClient({ datasourceUrl: runtimeDatabaseUrl() });
const products = await prisma.product.findMany({ include: { brand: true } });
await fs.mkdir(OUT, { recursive: true });

const force = process.argv.includes("--force");
const report = { ok: [], failed: [] };
const have = new Set(await fs.readdir(OUT));

for (const p of products) {
  if (!force && [...have].some((f) => f.startsWith(`${p.slug}.`))) { report.ok.push(p.slug); continue; }

  const pdp = overrides[p.slug] || (await findPdp(p.brand.name, p.name));
  if (!pdp) { report.failed.push({ slug: p.slug, reason: "page introuvable" }); console.log("✗", p.slug); await sleep(350); continue; }

  const img = await findImage(pdp, p.name);
  if (!img) { report.failed.push({ slug: p.slug, reason: "image non concordante", pdp }); console.log("✗", p.slug); await sleep(350); continue; }

  const saved = await save(img, p.slug);
  if (!saved) { report.failed.push({ slug: p.slug, reason: "téléchargement refusé", img }); console.log("✗", p.slug); await sleep(350); continue; }

  await prisma.product.update({ where: { id: p.id }, data: { imageKeys: JSON.stringify([saved]) } });
  report.ok.push(p.slug); console.log("✓", p.slug);
  await sleep(350);
}

await prisma.$disconnect();
await fs.writeFile(REPORT, JSON.stringify(report, null, 2));
console.log(`\n${report.ok.length} ok · ${report.failed.length} échecs — voir prisma/images.report.json`);
