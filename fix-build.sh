#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    for f in lib/filler.ts app/actions.ts app/admin/page.tsx components/Header.tsx components/Footer.tsx components/Hero.tsx app/page.tsx "app/paquets/[slug]/page.tsx" app/paquets/page.tsx scripts/fetch-product-images.mjs; do
      [ -f "$f" ] && { mkdir -p "$B/$(basename "$ROOT/$T")/$(dirname "$f")"; cp "$f" "$B/$(basename "$ROOT/$T")/$f"; }
    done
    echo "── $(pwd)"

# ══ 1. pièces 20–100 € ══
python3 - <<'PY'
import pathlib
p = pathlib.Path("lib/filler.ts"); t = p.read_text()
if "socks-court" in t:
    print("  = pièces déjà ajoutées")
else:
    t = t.replace("];", '''  ["socks-court","Chaussettes courtes","Lacoste","Accessoires",22,70],
  ["socks-arch","Chaussettes de maintien","Nike","Accessoires",26,65],
  ["cap-twill","Casquette twill brodée","Carhartt","Accessoires",49,45],
  ["cap-cord","Casquette en velours côtelé","New Era","Accessoires",55,38],
  ["beanie-rib","Bonnet côtelé fin","Nike","Accessoires",34,50],
  ["tee-pocket","T-shirt poche poitrine","Carhartt","Accessoires",58,42],
  ["tee-heavy","T-shirt coton épais","Adidas","Accessoires",45,48],
  ["belt-web","Ceinture sangle tissée","Carhartt","Accessoires",52,40],
  ["belt-poly","Ceinture polyvalente","Lacoste","Accessoires",68,34],
  ["wallet-card-slim","Porte-cartes fin","Coach","Accessoires",95,30],
  ["wallet-zip-small","Petit portefeuille zippé","Lacoste","Accessoires",88,28],
  ["keyring-leather","Porte-clés cuir tressé","Coach","Accessoires",46,44],
  ["keyring-chain","Porte-clés chaîne","Prada","Accessoires",92,26],
  ["pouch-cosmetic","Trousse de toilette","Adidas","Accessoires",38,46],
  ["pouch-pencil","Trousse scolaire","Nike","Accessoires",28,52],
  ["glasses-case-soft","Étui souple à lunettes","Ray-Ban","Accessoires",24,60],
  ["glasses-strap","Cordon à lunettes","Ray-Ban","Accessoires",21,58],
  ["scarf-cotton","Foulard coton imprimé","Burberry","Accessoires",98,24],
  ["scarf-silk-mini","Mini carré de soie","Hermès","Accessoires",99,22],
  ["socks-logo-trio","Lot de 3 chaussettes logo","Gucci","Accessoires",85,30],
  ["tote-canvas","Tote bag toile","Carhartt","Accessoires",42,44],
  ["bottle-steel","Bouteille acier 600 ml","Nike","Accessoires",36,48],
  ["mug-enamel","Mug émaillé","Carhartt","Accessoires",29,52],
  ["cord-cap","Casquette cord","Prada","Accessoires",95,24],
];''', 1)
    p.write_text(t); print("  ✓ 24 pièces 20–100 €")
PY

# ══ 2. rareté recalculée ══
python3 - <<'PY'
import pathlib
p = pathlib.Path("app/actions.ts"); t = p.read_text()
if "recomputeRarityAction" in t:
    print("  = action présente")
else:
    t = t.rstrip() + '''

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
'''
    p.write_text(t); print("  ✓ action raretés")

a = pathlib.Path("app/admin/page.tsx"); s = a.read_text()
if "recomputeRarityAction" not in s:
    import re
    m = re.search(r'import \{([^}]*)\} from "@/app/actions";', s)
    names = [x.strip() for x in m.group(1).split(",") if x.strip()] + ["recomputeRarityAction"]
    s = s[:m.start()] + "import { " + ", ".join(sorted(set(names))) + ' } from "@/app/actions";' + s[m.end():]
    s = s.replace('<button className="btn btn-sm btn-ghost">Ajouter des pièces</button>',
                  '<button className="btn btn-sm btn-ghost">Ajouter des pièces</button>\n        <form action={recomputeRarityAction}><button className="btn btn-sm btn-ghost">Recalculer les raretés</button></form>', 1)
    a.write_text(s); print("  ✓ bouton raretés")
PY

# ══ 3. renommage ══
python3 - <<'PY'
import pathlib
R = [
  ("components/Header.tsx", '["/paquets", "Paquets"]', '["/paquets", "Mystery box"]'),
  ("components/Footer.tsx", '["/paquets", "Collections"]', '["/paquets", "Mystery box"]'),
  ("components/Hero.tsx", "Ouvrir une enveloppe", "Ouvrir une mystery box"),
  ("app/page.tsx", "Paliers <span className=\"h-serif\">en vedette</span>", "Mystery box <span className=\"h-serif\">en vedette</span>"),
  ("app/page.tsx", "Voir les cinq", "Voir les cinq"),
  ("app/page.tsx", "Choisir un paquet", "Choisir une box"),
  ("app/page.tsx", "Ouvrir le paquet", "Ouvrir la box"),
  ("app/page.tsx", "Paquet payé", "Box payée"),
  ("app/paquets/page.tsx", "Cinq paliers <span className=\"h-serif\">scellés</span>", "Cinq mystery box <span className=\"h-serif\">scellées</span>"),
  ("app/paquets/[slug]/page.tsx", "← Toutes les allocations", "← Toutes les mystery box"),
  ("app/paquets/[slug]/page.tsx", "Prix recalculé sur le stock en direct au moment du débit.", "Prix recalculé sur le stock en direct au moment du débit."),
  ("components/RevealStage.tsx", "Paquet payé", "Box payée"),
  ("app/actions.ts", "`Paquet — ${pack.name}`", "`Mystery box — ${pack.name}`"),
]
for rel, old, new in R:
    p = pathlib.Path(rel)
    if not p.exists(): continue
    t = p.read_text()
    if old not in t or new in t: continue
    p.write_text(t.replace(old, new, 1)); print("  ✓", rel, "→", new[:40])
PY

# ══ 4. résolveur d'images fiabilisé ══
cat > scripts/fetch-product-images.mjs <<'F_EOF'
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

const prisma = new PrismaClient();
const products = await prisma.product.findMany({ include: { brand: true } });
await prisma.$disconnect();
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

  report.ok.push(p.slug); console.log("✓", p.slug);
  await sleep(350);
}

await fs.writeFile(REPORT, JSON.stringify(report, null, 2));
console.log(`\n${report.ok.length} ok · ${report.failed.length} échecs — voir prisma/images.report.json`);
F_EOF
    echo "  ✓ résolveur fiabilisé"
  )
done
echo "Terminé."