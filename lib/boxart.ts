export function boxArt(key: string, w = 700, slug?: string) {
  // A box slug is the stable identity: every collection gets its own generated cover.
  if (slug) return `/box-art/${encodeURIComponent(slug)}.svg`;
  if (key.startsWith("http") || key.startsWith("/")) return key;
  return "/box-art/collection.svg";
}
