/** CDN public HypeDrop : nom de fichier = nom du produit. */
export function dropImg(name: string, w = 700) {
  return `https://imgix.hypedrop.com/${encodeURIComponent(name)}.png?auto=format&w=${w}`;
}
