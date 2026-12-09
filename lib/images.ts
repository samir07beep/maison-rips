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
    return keys.map((k) => (k.startsWith("http") || k.startsWith("/") ? k : unsplash(k)));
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
