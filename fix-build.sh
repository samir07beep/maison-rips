#!/usr/bin/env bash
set -uo pipefail
ROOT="$(pwd)"

for T in "." "maison-rips"; do
  [ -f "$ROOT/$T/package.json" ] || continue
  ( cd "$ROOT/$T"
    w() { mkdir -p "$(dirname "$1")"; cat > "$1"; }
    echo "── $(pwd)"

w lib/i18n.ts <<'F_EOF'
export type Locale = "fr" | "en";
type Dict = Record<string, string>;

const fr: Dict = {
  "nav.home": "Accueil", "nav.boxes": "Mystery box", "nav.market": "Marché", "nav.collection": "Collection",
  "nav.wallet": "Portefeuille", "nav.account": "Compte", "nav.how": "Comment ça marche", "nav.faq": "FAQ",
  "nav.house": "La maison", "nav.admin": "Admin", "nav.login": "Connexion", "nav.logout": "Sortir", "nav.balance": "Solde",
  "hero.tag": "Box scellées", "hero.tag2": "cotes publiées", "hero.t1": "Le sceau", "hero.t2": "tombe.",
  "hero.sub": "Maroquinerie, tech et streetwear de créateur dans des box closes. Prix calculé, cotes publiées, tirage serveur.",
  "hero.cta": "Ouvrir une box", "hero.cta2": "Voir les cotes",
  "hero.s1": "Ouvertes", "hero.s2": "Plus gros gain", "hero.s3": "Chance moyenne",
  "home.1e": "01 — Box closes", "home.1t": "Mystery box", "home.1m": "en vedette", "home.1l": "Voir les cinq",
  "home.2e": "02 — Derniers drops", "home.2t": "Sorties du", "home.2m": "coffre",
  "home.3e": "03 — Plus hautes valeurs", "home.3t": "Pièces", "home.3m": "d'exception",
  "home.4e": "Le principe", "home.4t": "Quatre étapes,", "home.4m": "entièrement publiées",
  "home.s1t": "Crédite ton portefeuille", "home.s1d": "Carte ou virement. Solde en EUR, USD ou CAD.",
  "home.s2t": "Choisis une box", "home.s2d": "Chaque palier publie ses issues et leurs cotes.",
  "home.s3t": "Ouvre la box", "home.s3d": "Tirage serveur, stock décrémenté dans la même transaction.",
  "home.s4t": "Garde, revends ou fais livrer", "home.s4d": "Courrier assuré, ou crédit immédiat au taux annoncé.",
  "boxes.tag": "Les box", "boxes.t1": "Cinq mystery box", "boxes.t2": "scellées",
  "boxes.intro": "Le prix de chaque palier est calculé sur sa valeur espérée, marge comprise. Toutes les issues, raretés et cotes sont publiées.",
  "boxes.foot": "Prix produits indicatifs contrôlés le 09/12/2026, pas des expertises. Un tirage peut rendre moins que le prix payé.",
  "card.chance": "% de dépasser le prix", "card.table": "Cotes", "card.open": "Ouvrir",
  "card.max": "Gain maximal", "card.price": "Prix du sceau", "card.ev": "Retour moyen", "card.live": "issues",
  "detail.back": "← Toutes les box", "detail.price": "Prix", "detail.forced": " (fixé)",
  "detail.ev": "Valeur espérée", "detail.margin": "Marge maison", "detail.chance": "Chance de dépasser le prix",
  "detail.range": "Amplitude", "detail.live": "Issues", "detail.stock": "en stock",
  "detail.open": "Ouvrir pour", "detail.login": "Se connecter pour ouvrir",
  "detail.note": "Prix recalculé sur le stock en direct au débit.",
  "detail.table": "Table des", "detail.tableEm": "cotes", "detail.lines": "lignes",
  "detail.legend": "Lignes surlignées : valeur supérieure au prix.",
  "detail.eb": "Solde insuffisant.", "detail.es": "Compte suspendu.", "detail.ee": "Box épuisée.",
  "detail.reload": "Recharger", "detail.contact": "Contacter le bureau",
  "how.tag": "Mécanique", "how.t1": "Rien de caché, rien de", "how.t2": "retiré",
  "how.intro": "Une box scellée est un jeu de cotes publié, à prix fixe. Le tirage s'exécute côté serveur contre le stock réel.",
  "how.b1t": "Le tirage", "how.b1d": "Chaque box stocke un poids par rareté. Seules les lignes en stock participent, et la ligne atteinte est décrémentée dans la même transaction.",
  "how.b2t": "Les cotes publiées", "how.b2d": "Chaque page liste toutes les issues avec leur pourcentage et le stock restant. Les cotes évoluent avec l'inventaire.",
  "how.b3t": "La valeur espérée", "how.b3d": "Moyenne pondérée des valeurs sur ces mêmes poids, recalculée à chaque chargement.",
  "how.b4t": "Quatre sorties", "how.b4d": "Garder, revendre au taux annoncé, mettre en vente, ou expédier en assuré.",
  "how.no": "Ce qu'on ne promet pas", "how.not": "Aucun rendement garanti. Les valeurs sont des prix indicatifs, pas des expertises.",
  "how.cta": "Explorer les box", "how.faq": "Lire la FAQ",
  "faq.tag": "Support", "faq.title": "Questions", "faq.intro": "Les réponses qu'on voudrait lire si on achetait.",
  "faq.q1": "Les produits sont-ils réels ?", "faq.a1": "Oui. Chaque ligne est une pièce nommée et vérifiable des maisons listées.",
  "faq.q2": "Comment les valeurs sont-elles fixées ?", "faq.a2": "Prix de détail indicatifs ou comparables vérifiés, contrôlés à la date du pied de page.",
  "faq.q3": "Les cotes sont-elles fixes ?", "faq.a3": "Les poids sont fixés par la maison ; les pourcentages évoluent avec le stock. Les deux sont publiés.",
  "faq.q4": "Quel est le taux de rachat ?", "faq.a4": "62 % de la valeur vérifiée, crédités instantanément. Réglable côté bureau.",
  "faq.q5": "Deux clients peuvent-ils obtenir la dernière pièce ?", "faq.a5": "Non. L'allocation est sérialisée côté serveur.",
  "faq.q6": "Délais d'expédition ?", "faq.a6": "Deux à quatre jours en France, cinq à huit à l'international, assuré et signé.",
  "faq.q7": "Les pièces arrivent-elles authentifiées ?", "faq.a7": "Chaque pièce part avec son rapport d'état et son dossier de provenance.",
  "faq.q8": "Quelles devises ?", "faq.a8": "EUR par défaut, USD et CAD en affichage. Règlement en EUR.",
  "faq.q9": "Qu'est-ce qui n'est pas inclus ?", "faq.a9": "Taxes et droits hors du pays de destination.",
  "faq.more": "Toujours sans réponse", "faq.moreSub": "Le bureau répond sous un jour ouvré.", "faq.cta": "Contacter le bureau",
  "house.tag": "La maison", "house.t1": "Une boutique à enveloppe", "house.t2": "scellée",
  "house.p1": "Née d'une irritation : le commerce de l'inconnu cache ses calculs. On a gardé le frisson et publié l'arithmétique.",
  "house.s1": "Maisons", "house.s2": "Lignes", "house.s3": "Cotes publiées",
  "house.p2": "Chaque pièce est photographiée et notée avant scellage. Rien n'entre dans une box sans rapport d'état.",
  "house.p3": "Pas un marché d'inconnus, pas une loterie. Une boutique qui vend dans le noir et dit ce qu'il y a dans le noir.",
  "house.pr": "Principes", "house.p1t": "Publier les calculs", "house.p1d": "Cotes, valeurs et stock sur chaque page.",
  "house.p2t": "Sérialiser le tirage", "house.p2d": "Serveur, transaction unique, aucun override.",
  "house.p3t": "Noter avant de sceller", "house.p3d": "Photos et rapports d'état précèdent l'allocation.",
  "house.p4t": "Prix honnêtes", "house.p4d": "Valeurs contrôlées et datées.",
  "contact.tag": "Le bureau", "contact.title": "Contact", "contact.intro": "Allocations, expéditions, authentification.",
  "contact.name": "Nom", "contact.email": "Email", "contact.subject": "Sujet", "contact.message": "Message",
  "contact.ph": "Comment le bureau peut aider ?", "contact.send": "Envoyer",
  "contact.s1": "Allocation", "contact.s2": "Expédition", "contact.s3": "Authentification", "contact.s4": "Rachat", "contact.s5": "Autre",
  "contact.mail": "Bureau", "contact.hours": "Horaires", "contact.hoursV": "Lun–Sam, 9h–18h",
  "auth.tag": "Adhésion", "auth.t1": "Entre dans la", "auth.t2": "maison",
  "auth.sub": "Un compte est requis pour sceller. 600 € de crédit de démonstration à l'inscription.",
  "auth.reg": "Créer un compte", "auth.login": "Déjà client", "auth.name": "Nom complet",
  "auth.email": "vous@domaine.fr", "auth.pass": "Mot de passe (8+)", "auth.passS": "Mot de passe",
  "auth.create": "Créer le compte", "auth.signin": "Se connecter",
  "auth.demo": "Démo : client@maison-rips.fr / demonstration",
  "auth.eb": "Identifiants incorrects.", "auth.ee": "Cet email est déjà utilisé.",
  "auth.es": "Compte suspendu par le bureau.", "auth.ef": "Nom, email et mot de passe (8) requis.",
  "footer.text": "Une maison de box scellées pour la mode de créateur, la tech et les accessoires rares. Chaque allocation est séquencée côté serveur.",
  "footer.house": "Maison", "footer.about": "À propos", "footer.boxes": "Mystery box", "footer.market": "Marché", "footer.faq": "FAQ",
  "footer.account": "Compte", "footer.dash": "Tableau de bord", "footer.wallet": "Portefeuille", "footer.collection": "Collection", "footer.contact": "Contact", "footer.admin": "Admin",
  "footer.legal": "© 2026 Maison Rips — démonstration", "footer.prices": "Prix indicatifs · 09/12/2026",
  "market.tag": "Entre clients", "market.t1": "Le", "market.t2": "marché",
  "market.intro": "Pièces libérées par d'autres clients.", "market.empty": "Aucune annonce en ligne", "market.buy": "Acheter",
  "prod.back": "← Marché", "prod.verified": "Valeur vérifiée", "prod.cond": "État", "prod.prov": "Provenance",
  "prod.provN": "Boutique · non porté", "prod.provU": "Propriétaire unique · documenté",
  "prod.buyback": "Offre de rachat", "prod.buy": "Acheter à", "prod.none": "Aucune annonce active.",
  "prod.ins": "Courrier assuré", "prod.cert": "Carte d'authenticité", "prod.ret": "Retour 14 jours",
  "prod.doc": "Documentation", "prod.d1t": "Rapport d'état", "prod.d1d": "Noté et photographié avant scellage.",
  "prod.d2t": "Provenance", "prod.d2d": "Facture ou trace de revente vérifiée.",
  "prod.d3t": "Authentification", "prod.d3d": "Numéro de série et matière contrôlés.",
  "prod.tier1": "Exception", "prod.tier2": "Rare", "prod.tier3": "Notable", "prod.tier4": "Cœur",
  "col.tag": "Coffre privé", "col.t1": "Ma", "col.t2": "collection", "col.n": "pièce(s) détenue(s)",
  "col.value": "Valorisation", "col.empty": "Le coffre est vide", "col.cta": "Explorer les box",
  "col.keep": "Revendre", "col.list": "Vendre", "col.ship": "Expédier",
  "wal.tag": "Solde de la maison", "wal.av": "Disponible. Rachats crédités instantanément.",
  "wal.re": "Recharger", "wal.free": "Montant libre", "wal.add": "Ajouter", "wal.sim": "Processeur simulé.",
  "wal.tx": "Transactions", "wal.lines": "lignes",
  "acc.tag": "Compte", "acc.since": "membre depuis", "acc.bal": "Solde", "acc.seals": "Tirages",
  "acc.spent": "Dépensé", "acc.hist": "Historique des tirages", "acc.none": "Aucun tirage.",
  "acc.ship": "Expéditions", "acc.noneS": "Aucune demande.", "acc.ref": "Code de parrainage",
  "acc.refN": "Chaque premier sceau crédite 25 € aux deux portefeuilles.", "acc.val": "Valorisation",
  "rev.open": "Ouverture", "rev.seal": "Le sceau cède", "rev.piece": "Votre pièce",
  "rev.above": "Au-dessus du prix", "rev.below": "En dessous du prix", "rev.paid": "Box payée",
  "rev.keep": "Conserver", "rev.sell": "Revendre", "rev.list": "Mettre en vente", "rev.ship": "Expédier",
  "rev.sound": "Son", "rev.est": "estimé",
};

const en: Dict = {
  "nav.home": "Home", "nav.boxes": "Mystery boxes", "nav.market": "Market", "nav.collection": "Collection",
  "nav.wallet": "Wallet", "nav.account": "Account", "nav.how": "How it works", "nav.faq": "FAQ",
  "nav.house": "The house", "nav.admin": "Admin", "nav.login": "Sign in", "nav.logout": "Sign out", "nav.balance": "Balance",
  "hero.tag": "Sealed boxes", "hero.tag2": "odds published", "hero.t1": "Break the", "hero.t2": "seal.",
  "hero.sub": "Designer leather goods, tech and streetwear inside sealed boxes. Calculated pricing, published odds, server-side draw.",
  "hero.cta": "Open a box", "hero.cta2": "See the odds",
  "hero.s1": "Opened", "hero.s2": "Biggest drop", "hero.s3": "Average chance",
  "home.1e": "01 — Sealed boxes", "home.1t": "Featured", "home.1m": "mystery boxes", "home.1l": "See all five",
  "home.2e": "02 — Latest drops", "home.2t": "Out of the", "home.2m": "vault",
  "home.3e": "03 — Highest value", "home.3t": "Exceptional", "home.3m": "pieces",
  "home.4e": "How it works", "home.4t": "Four steps,", "home.4m": "fully published",
  "home.s1t": "Top up your wallet", "home.s1d": "Card or transfer. Balance in EUR, USD or CAD.",
  "home.s2t": "Pick a box", "home.s2d": "Every tier publishes its outcomes and odds.",
  "home.s3t": "Open the box", "home.s3d": "Server-side draw, stock decremented in the same transaction.",
  "home.s4t": "Keep, sell back or ship", "home.s4d": "Insured mail, or instant credit at the stated rate.",
  "boxes.tag": "The boxes", "boxes.t1": "Five sealed", "boxes.t2": "mystery boxes",
  "boxes.intro": "Each tier is priced from its real expected value, margin included. Every outcome, rarity and odd is published.",
  "boxes.foot": "Indicative prices checked 2026-12-09, not appraisals. A draw can return less than the price paid.",
  "card.chance": "% to beat the price", "card.table": "Odds", "card.open": "Open",
  "card.max": "Max win", "card.price": "Seal price", "card.ev": "Average return", "card.live": "outcomes",
  "detail.back": "← All boxes", "detail.price": "Price", "detail.forced": " (set)",
  "detail.ev": "Expected value", "detail.margin": "House margin", "detail.chance": "Chance to beat the price",
  "detail.range": "Range", "detail.live": "Outcomes", "detail.stock": "in stock",
  "detail.open": "Open for", "detail.login": "Sign in to open",
  "detail.note": "Price recalculated against live stock at charge time.",
  "detail.table": "Odds", "detail.tableEm": "table", "detail.lines": "rows",
  "detail.legend": "Highlighted rows: value above the price.",
  "detail.eb": "Insufficient balance.", "detail.es": "Account suspended.", "detail.ee": "Box sold out.",
  "detail.reload": "Top up", "detail.contact": "Contact the house",
  "how.tag": "Mechanics", "how.t1": "Nothing hidden, nothing", "how.t2": "pulled",
  "how.intro": "A sealed box is a published odds game at a fixed price. The draw runs server-side against real stock.",
  "how.b1t": "The draw", "how.b1d": "Each box stores a weight per rarity. Only in-stock rows participate, and the hit row is decremented in the same transaction.",
  "how.b2t": "Published odds", "how.b2d": "Every page lists all outcomes with percentage and remaining stock. Odds move with inventory.",
  "how.b3t": "Expected value", "how.b3d": "Weighted average of item values on those weights, recalculated on each load.",
  "how.b4t": "Four exits", "how.b4d": "Keep, sell back at the stated rate, list, or ship insured.",
  "how.no": "What we don't promise", "how.not": "No guaranteed return. Values are indicative prices, not appraisals.",
  "how.cta": "Explore the boxes", "how.faq": "Read the FAQ",
  "faq.tag": "Support", "faq.title": "Questions", "faq.intro": "The answers we'd want before buying.",
  "faq.q1": "Are the items real?", "faq.a1": "Yes. Every row is a named, verifiable piece from the listed houses.",
  "faq.q2": "How are values set?", "faq.a2": "Indicative retail prices or verified comparables, checked on the footer date.",
  "faq.q3": "Are the odds fixed?", "faq.a3": "Weights are set by the house; percentages move with stock. Both are published.",
  "faq.q4": "What is the buyback rate?", "faq.a4": "62% of verified value, credited instantly. Adjustable in the back office.",
  "faq.q5": "Can two customers get the last piece?", "faq.a5": "No. Allocation is serialised server-side.",
  "faq.q6": "Shipping times?", "faq.a6": "Two to four days in France, five to eight internationally, insured and signed.",
  "faq.q7": "Do items arrive authenticated?", "faq.a7": "Every piece ships with a condition report and provenance file.",
  "faq.q8": "Which currencies?", "faq.a8": "EUR by default, USD and CAD for display. Settlement in EUR.",
  "faq.q9": "What isn't included?", "faq.a9": "Taxes and duties outside the destination country.",
  "faq.more": "Still unanswered", "faq.moreSub": "The house replies within one business day.", "faq.cta": "Contact the house",
  "house.tag": "The house", "house.t1": "A shop with a sealed", "house.t2": "envelope",
  "house.p1": "Born from an irritation: trading in the unknown hides its maths. We kept the thrill and published the arithmetic.",
  "house.s1": "Houses", "house.s2": "Rows", "house.s3": "Odds published",
  "house.p2": "Every piece is photographed and graded before sealing. Nothing enters a box without a condition report.",
  "house.p3": "Not a strangers' marketplace, not a lottery. A shop that sells in the dark and says what is in the dark.",
  "house.pr": "Principles", "house.p1t": "Publish the maths", "house.p1d": "Odds, values and stock on every page.",
  "house.p2t": "Serialise the draw", "house.p2d": "Server-side, single transaction, no override.",
  "house.p3t": "Grade before sealing", "house.p3d": "Photos and condition reports precede allocation.",
  "house.p4t": "Honest pricing", "house.p4d": "Checked, dated values.",
  "contact.tag": "The house", "contact.title": "Contact", "contact.intro": "Allocations, shipping, authentication.",
  "contact.name": "Name", "contact.email": "Email", "contact.subject": "Subject", "contact.message": "Message",
  "contact.ph": "How can the house help?", "contact.send": "Send",
  "contact.s1": "Allocation", "contact.s2": "Shipping", "contact.s3": "Authentication", "contact.s4": "Buyback", "contact.s5": "Other",
  "contact.mail": "House", "contact.hours": "Hours", "contact.hoursV": "Mon–Sat, 9am–6pm",
  "auth.tag": "Membership", "auth.t1": "Enter the", "auth.t2": "house",
  "auth.sub": "An account is required to seal. €600 demo credit on sign-up.",
  "auth.reg": "Create an account", "auth.login": "Already a member", "auth.name": "Full name",
  "auth.email": "you@domain.com", "auth.pass": "Password (8+)", "auth.passS": "Password",
  "auth.create": "Create account", "auth.signin": "Sign in",
  "auth.demo": "Demo: client@maison-rips.fr / demonstration",
  "auth.eb": "Wrong credentials.", "auth.ee": "That email is already taken.",
  "auth.es": "Account suspended by the house.", "auth.ef": "Name, email and an 8-character password required.",
  "footer.text": "A house of sealed boxes for designer fashion, tech and rare accessories. Every allocation is serialised server-side.",
  "footer.house": "House", "footer.about": "About", "footer.boxes": "Mystery boxes", "footer.market": "Market", "footer.faq": "FAQ",
  "footer.account": "Account", "footer.dash": "Dashboard", "footer.wallet": "Wallet", "footer.collection": "Collection", "footer.contact": "Contact", "footer.admin": "Admin",
  "footer.legal": "© 2026 Maison Rips — demo", "footer.prices": "Indicative prices · 2026-12-09",
  "market.tag": "Between members", "market.t1": "The", "market.t2": "market",
  "market.intro": "Pieces released by other members.", "market.empty": "No live listings", "market.buy": "Buy",
  "prod.back": "← Market", "prod.verified": "Verified value", "prod.cond": "Condition", "prod.prov": "Provenance",
  "prod.provN": "Boutique · unworn", "prod.provU": "Single owner · documented",
  "prod.buyback": "Buyback offer", "prod.buy": "Buy for", "prod.none": "No active listing.",
  "prod.ins": "Insured mail", "prod.cert": "Authenticity card", "prod.ret": "14-day returns",
  "prod.doc": "Documentation", "prod.d1t": "Condition report", "prod.d1d": "Graded and shot before sealing.",
  "prod.d2t": "Provenance", "prod.d2d": "Invoice or verified resale trail.",
  "prod.d3t": "Authentication", "prod.d3d": "Serial and material checked.",
  "prod.tier1": "Exception", "prod.tier2": "Rare", "prod.tier3": "Notable", "prod.tier4": "Core",
  "col.tag": "Private vault", "col.t1": "My", "col.t2": "collection", "col.n": "piece(s) held",
  "col.value": "Valuation", "col.empty": "The vault is empty", "col.cta": "Explore the boxes",
  "col.keep": "Sell back", "col.list": "List", "col.ship": "Ship",
  "wal.tag": "House balance", "wal.av": "Available. Buybacks credited instantly.",
  "wal.re": "Top up", "wal.free": "Custom amount", "wal.add": "Add", "wal.sim": "Simulated processor.",
  "wal.tx": "Transactions", "wal.lines": "rows",
  "acc.tag": "Account", "acc.since": "member since", "acc.bal": "Balance", "acc.seals": "Draws",
  "acc.spent": "Spent", "acc.hist": "Draw history", "acc.none": "No draws.",
  "acc.ship": "Shipments", "acc.noneS": "No requests.", "acc.ref": "Referral code",
  "acc.refN": "Every first seal credits €25 to both wallets.", "acc.val": "Valuation",
  "rev.open": "Opening", "rev.seal": "The seal gives", "rev.piece": "Your piece",
  "rev.above": "Above the price", "rev.below": "Below the price", "rev.paid": "Box paid",
  "rev.keep": "Keep", "rev.sell": "Sell back", "rev.list": "List", "rev.ship": "Ship",
  "rev.sound": "Sound", "rev.est": "est.",
};

export const DICT: Record<Locale, Dict> = { fr, en };
export function translator(locale: Locale) {
  return (key: string) => DICT[locale][key] ?? DICT.fr[key] ?? key;
}
F_EOF

w lib/locale.ts <<'F_EOF'
import "server-only";
import { cookies } from "next/headers";
import { translator, type Locale } from "./i18n";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get("mr_lang")?.value;
  return v === "en" ? "en" : "fr";
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: translator(locale) };
}
F_EOF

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
  return `${CDN}${BOX[key] ?? BOX.default}?auto=format&w=${w}`;
}
F_EOF

w components/LangSwitch.tsx <<'F_EOF'
"use client";
import { setLocaleAction } from "@/app/actions";

export default function LangSwitch({ current }: { current: string }) {
  return (
    <div className="flex rounded-full border border-white/20 p-0.5">
      {["fr", "en"].map((l) => (
        <form key={l} action={setLocaleAction}>
          <input type="hidden" name="locale" value={l} />
          <button className={`rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-[.1em] ${current === l ? "bg-gold2 text-bg" : "text-white/45"}`}>{l}</button>
        </form>
      ))}
    </div>
  );
}
F_EOF

python3 - <<'PY'
import pathlib
p = pathlib.Path("app/actions.ts"); t = p.read_text()
if "setLocaleAction" not in t:
    t = t.replace("export async function setCurrencyAction",
'''export async function setLocaleAction(formData: FormData) {
  const v = String(formData.get("locale") || "fr");
  const jar = await cookies();
  jar.set("mr_lang", v === "en" ? "en" : "fr", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setCurrencyAction''', 1)
    p.write_text(t); print("  ✓ action langue")
PY
  )
done
echo "  ✓ socle"