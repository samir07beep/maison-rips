#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    echo "── $(pwd)"
python3 - <<'PY'
import pathlib, sys

def patch(rel, pairs, label):
    p = pathlib.Path(rel)
    if not p.exists(): print("  · absent", rel); return
    t = p.read_text(); done = 0
    for old, new in pairs:
        if new in t: continue
        if old not in t: continue
        t = t.replace(old, new, 1); done += 1
    if done: p.write_text(t); print("  ✓", label)
    else: print("  · rien à faire :", label)

patch("components/PackCard.tsx", [
  ('import { unsplash } from "@/lib/images";', 'import { boxArt } from "@/lib/boxart";'),
  ('src={unsplash(ART[pack.artKey] ?? ART.acc)}', 'src={boxArt(pack.artKey)}'),
  ('className="absolute inset-0 h-full w-full object-cover opacity-50 saturate-75 transition duration-1000 group-hover:scale-110 group-hover:opacity-65"',
   'className="absolute inset-0 h-full w-full object-contain p-6 opacity-90 transition duration-1000 group-hover:scale-105"'),
], "PackCard")

patch("app/paquets/[slug]/page.tsx", [
  ('import { unsplash } from "@/lib/images";', 'import { boxArt } from "@/lib/boxart";'),
  ('src={unsplash(ART[pack.artKey] ?? ART.acc)}', 'src={boxArt(pack.artKey, 900)}'),
  ('className="absolute inset-0 h-full w-full object-cover opacity-55"',
   'className="absolute inset-0 h-full w-full object-contain p-10 opacity-95"'),
], "page détail")

# ART devient inutile : on le retire s'il n'est plus référencé
for rel in ["components/PackCard.tsx", "app/paquets/[slug]/page.tsx"]:
    p = pathlib.Path(rel)
    if not p.exists(): continue
    t = p.read_text()
    if "ART[" in t: continue
    import re
    t2 = re.sub(r'\nconst ART: Record<string, string> = \{[^}]*\};\n', '\n', t, count=1)
    if t2 != t: p.write_text(t2); print("  ✓ ART retiré de", rel)
PY
  )
done
echo "Terminé."