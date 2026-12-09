#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"
for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
python3 - <<'PY'
import pathlib, re, sys

def ensure_import(rel, name):
    p = pathlib.Path(rel)
    if not p.exists(): print("  · absent", rel); return
    t = p.read_text()
    m = re.search(r'import \{([^}]*)\} from "@/app/actions";', t)
    if not m:
        print("  · import actions introuvable dans", rel); return
    names = [n.strip() for n in m.group(1).split(",") if n.strip()]
    if name in names:
        print("  =", name, "déjà importé dans", rel); return
    names.append(name)
    t = t[:m.start()] + "import { " + ", ".join(sorted(names)) + ' } from "@/app/actions";' + t[m.end():]
    p.write_text(t)
    print("  ✓", name, "importé dans", rel)

ensure_import("app/admin/page.tsx", "resetWeightsAction")
ensure_import("app/admin/catalogue/page.tsx", "setProductImageAction")
ensure_import("app/admin/utilisateurs/page.tsx", "resetPasswordAction")

# vérifie que chaque nom utilisé dans un formAction/action existe bien à l'import
for rel in ["app/admin/page.tsx", "app/admin/catalogue/page.tsx", "app/admin/utilisateurs/page.tsx"]:
    p = pathlib.Path(rel)
    if not p.exists(): continue
    t = p.read_text()
    m = re.search(r'import \{([^}]*)\} from "@/app/actions";', t)
    have = set() if not m else {n.strip() for n in m.group(1).split(",") if n.strip()}
    used = set(re.findall(r'(?:action|formAction)=\{(\w+)\}', t))
    missing = used - have
    if missing:
        names = sorted(have | missing)
        t = t[:m.start()] + "import { " + ", ".join(names) + ' } from "@/app/actions";' + t[m.end():]
        p.write_text(t)
        print("  ✓", rel, "complété :", ", ".join(sorted(missing)))
    else:
        print("  =", rel, "imports complets")
PY
  )
done
echo "Terminé."