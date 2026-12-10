#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    echo "── $(pwd)"
python3 - <<'PY'
import pathlib, re
p = pathlib.Path("app/actions.ts"); t = p.read_text()

if re.search(r'import \{[^}]*\bpackOdds\b[^}]*\} from "@/lib/allocation";', t):
    print("  = packOdds déjà importé")
else:
    m = re.search(r'import \{([^}]*)\} from "@/lib/allocation";', t)
    if m:
        names = [n.strip() for n in m.group(1).split(",") if n.strip()] + ["packOdds"]
        t = t[:m.start()] + "import { " + ", ".join(sorted(set(names))) + ' } from "@/lib/allocation";' + t[m.end():]
    else:
        anchor = 'import { prisma } from "@/lib/db";'
        if anchor not in t:
            raise SystemExit("  ✗ ancre lib/db absente")
        t = t.replace(anchor, anchor + '\nimport { packOdds } from "@/lib/allocation";', 1)
    p.write_text(t); print("  ✓ packOdds importé")

# contrôle : tout appel de packOdds/allocate doit être couvert
have = re.search(r'import \{([^}]*)\} from "@/lib/allocation";', p.read_text())
names = {n.strip() for n in have.group(1).split(",")} if have else set()
used = set(re.findall(r'\b(allocate|packOdds)\(', p.read_text()))
missing = used - names
if missing:
    print("  ✗ encore manquant :", ", ".join(missing))
else:
    print("  = imports allocation complets")
PY
  )
done
echo "Terminé."