#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
B="$ROOT/.fix-backup-$(date +%Y%m%d-%H%M%S)"; mkdir -p "$B"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    for f in prisma/schema.prisma lib/allocation.ts app/actions.ts app/admin/page.tsx prisma/seed-core.ts lib/catalogue-extra.ts; do
      [ -f "$f" ] && { mkdir -p "$B/$(basename "$ROOT/$T")/$(dirname "$f")"; cp "$f" "$B/$(basename "$ROOT/$T")/$f"; }
    done
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

python3 - <<'PY'
import pathlib
p = pathlib.Path("prisma/schema.prisma"); t = p.read_text()
if "priceOverrideCents" not in t:
    t = t.replace('  rtp           Float      @default(0.6)\n',
                  '  rtp           Float      @default(0.6)\n  priceOverrideCents Int?\n', 1)
    p.write_text(t); print("  ✓ Pack.priceOverrideCents")
else:
    print("  = champ présent")
PY

python3 - <<'PY'
import pathlib
p = pathlib.Path("lib/allocation.ts"); t = p.read_text()
if "priceOverrideCents" in t:
    print("  = allocation déjà à jour")
else:
    t = t.replace("  const priceCents = priceFromEv(expectedValueCents, pack?.rtp ?? 0.6);",
"""  const autoPriceCents = priceFromEv(expectedValueCents, pack?.rtp ?? 0.6);
  const priceCents = pack?.priceOverrideCents ?? autoPriceCents;""", 1)
    t = t.replace("    priceCents,\n    rtp:", "    priceCents,\n    autoPriceCents,\n    forced: pack?.priceOverrideCents != null,\n    rtp:", 1)
    p.write_text(t); print("  ✓ allocation : prix forcé prioritaire")
PY

# ═══════════ NOUVEAU CATALOGUE ═══════════
w lib/catalogue-extra.ts <<'F_EOF'
/** Pièces ajoutées : noms exacts pour que le résolveur trouve la page officielle. */
export const EXTRA: [string, string, string, string, number, number][] = [
  ["casquette-9forty-yankees","Casquette 9FORTY New York Yankees","New Era","Accessoires",38,40],
  ["casquette-trucker","Casquette trucker mesh","Carhartt","Accessoires",45,35],
  ["bonnet-cote-brode","Bonnet côtelé brodé","Carhartt","Accessoires",39,38],
  ["chaussettes-crew-trio","Lot de 3 chaussettes crew","Nike","Accessoires",19,60],
  ["chaussettes-sport-trio","Lot de 3 chaussettes de sport","Adidas","Accessoires",17,60],
  ["gourde-750-inox","Gourde inox 750 ml","Adidas","Accessoires",25,45],
  ["sac-banane-nylon-noir","Sac banane en nylon noir","Prada","Accessoires",890,12],
  ["porte-cartes-gg","Porte-cartes GG Supreme","Gucci","Accessoires",295,18],
  ["portefeuille-compact-triomphe","Portefeuille compact Triomphe","Celine","Accessoires",480,10],
  ["ceinture-triomphe-cuir","Ceinture Triomphe en cuir","Celine","Accessoires",590,9],
  ["echarpe-cachemire-check","Écharpe en cachemire Vintage Check","Burberry","Accessoires",590,8],
  ["carré-soie-twilly","Carré Twilly en soie","Hermès","Accessoires",215,14],
  ["bracelet-cordon-h","Bracelet cordon H","Hermès","Accessoires",190,16],
  ["bracelet-clou-fin","Bracelet Juste un Clou fin","Cartier","Accessoires",3450,3],
  ["bague-coco-crush","Bague Coco Crush or rose","Chanel","Joaillerie",2950,3],
  ["boucles-oreilles-perles","Boucles d'oreilles perles","Chanel","Joaillerie",690,6],
  ["collier-alhambra","Collier Alhambra nacre","Van Cleef & Arpels","Joaillerie",1850,3],
  ["lunettes-aviator-or","Lunettes Aviator dorées","Ray-Ban","Accessoires",215,16],
  ["lunettes-wayfarer","Lunettes Wayfarer","Ray-Ban","Accessoires",165,20],
  ["lunettes-cat-eye","Lunettes cat-eye","Prada","Accessoires",390,11],
  ["tote-nylon-re-edition","Tote Re-Edition en nylon","Prada","Sacs",1190,6],
  ["mini-sac-galleria","Mini sac Galleria","Prada","Sacs",2350,3],
  ["sac-seau-ophidia","Sac seau Ophidia GG","Gucci","Sacs",1690,4],
  ["sac-chain-kate","Sac chaîne Kate","Saint Laurent","Sacs",2450,3],
  ["sac-loulou-mini","Sac Loulou Mini","Saint Laurent","Sacs",1990,3],
  ["sac-neo-cagole","Sac Le Cagole Medium","Balenciaga","Sacs",2650,2],
  ["pochette-accessoires-lv","Pochette Accessoires Monogram","Louis Vuitton","Sacs",790,7],
  ["sac-alma-bb","Sac Alma BB Epi","Louis Vuitton","Sacs",1890,3],
  ["sac-picotin-18","Sac Picotin 18 Clémence","Hermès","Sacs",3450,2],
  ["sac-constance-18","Sac Constance 18 Epsom","Hermès","Sacs",12800,1],
  ["montre-prx","Montre PRX Powermatic 80","Tissot","Montres",720,6],
  ["montre-seiko-5","Montre 5 Sports SRPD","Seiko","Montres",285,10],
  ["montre-gshock","Montre G-Shock GA-2100","Casio","Montres",120,16],
  ["montre-aquaracer","Montre Aquaracer 200","TAG Heuer","Montres",2450,2],
  ["montre-explorer-36","Montre Explorer 36","Rolex","Montres",8150,1],
  ["montre-nautilus","Montre Nautilus 5711","Patek Philippe","Montres",68000,1],
  ["sweat-molleton","Sweat molleton uni","Carhartt","Prêt-à-porter",95,26],
  ["tee-boxy","T-shirt coupe boxy","Nike","Prêt-à-porter",45,42],
  ["polo-pique-lacoste","Polo piqué","Lacoste","Prêt-à-porter",78,30],
  ["chemise-oxford","Chemise Oxford","Ralph Lauren","Prêt-à-porter",115,24],
];
F_EOF

python3 - <<'PY'
import pathlib, re
p = pathlib.Path("app/actions.ts"); t = p.read_text()

if "seedProductsOnlyAction" in t:
    print("  = actions présentes")
else:
    t = t.rstrip() + '''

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
'''
    p.write_text(t); print("  ✓ actions : ajout pièces + prix forcé")

# console : champ de prix forcé
a = pathlib.Path("app/admin/page.tsx"); s = a.read_text()
if "setPriceOverrideAction" not in s:
    m = re.search(r'import \{([^}]*)\} from "@/app/actions";', s)
    names = [x.strip() for x in m.group(1).split(",") if x.strip()] + ["clearPriceOverrideAction", "seedProductsOnlyAction", "setPriceOverrideAction"]
    s = s[:m.start()] + "import { " + ", ".join(sorted(set(names))) + ' } from "@/app/actions";' + s[m.end():]

    s = s.replace('<form action={seedAction}><button className="btn btn-sm">Seeder si vide</button></form>',
'''<form action={seedAction}><button className="btn btn-sm">Seeder si vide</button></form>
        <form action={seedProductsOnlyAction}><button className="btn btn-sm btn-ghost">Ajouter des pièces</button></form>''', 1)

    s = s.replace('''              <p className="mt-1.5 text-[10px] text-white/35">
                Espérance''',
'''              <form action={setPriceOverrideAction} className="mt-2 flex flex-wrap items-end gap-2 border-t border-white/10 pt-2">
                <input type="hidden" name="packId" value={p.id} />
                <label className="block">
                  <span className="label">Prix forcé €</span>
                  <input name="price" type="number" step="0.01" min="1" defaultValue={odds.forced ? (odds.priceCents / 100).toFixed(2) : ""} placeholder="auto" className="mt-1 w-24 px-2 py-1" />
                </label>
                <button className="btn btn-sm">Fixer</button>
                <button formAction={clearPriceOverrideAction} className="pill">auto</button>
                <span className={`pill ${odds.forced ? "border-gold/50 text-gold2" : ""}`}>{odds.forced ? "prix manuel" : `auto ${formatPrice(odds.autoPriceCents, currency)}`}</span>
              </form>
              <p className="mt-1.5 text-[10px] text-white/35">
                Espérance''', 1)
    a.write_text(s); print("  ✓ console : prix forcé + bouton pièces")

# seed : intégrer EXTRA
sd = pathlib.Path("prisma/seed-core.ts"); st = sd.read_text()
if "EXTRA" not in st:
    st = st.replace('import { FILLER } from "../lib/filler";',
                    'import { FILLER } from "../lib/filler";\nimport { EXTRA } from "../lib/catalogue-extra";', 1)
    st = st.replace("  for (const [slug, name, brand, cat, eur, stock] of FILLER)",
                    "  for (const [slug, name, brand, cat, eur, stock] of [...EXTRA, ...FILLER])", 1)
    sd.write_text(st); print("  ✓ seed : EXTRA")
PY
  )
done
echo "Terminé."