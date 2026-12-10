import "server-only";
import { prisma } from "@/lib/db";

const DOMAINS: Record<string, string> = {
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
  "Ralph Lauren": "ralphlauren.com", Pokémon: "pokemon.com", Magic: "magic.wizards.com",
  "Bandai Namco": "bandainamcoent.com", Sega: "sega.com", Team17: "team17.com",
  Codemasters: "ea.com", EA: "ea.com", Bethesda: "bethesda.net",
  "Square Enix": "square-enix-games.com", Microsoft: "microsoft.com", Xbox: "xbox.com",
  Rockstar: "rockstargames.com", "McDonald's": "mcdonalds.com", Pepsi: "pepsi.com",
  "7-Eleven": "7-eleven.com", Kraft: "kraftheinz.com", LEGO: "lego.com",
  Jellycat: "jellycat.com", Supreme: "supremenewyork.com", Zegna: "zegna.com",
  HypeDrop: "hypedrop.com",
};

const STOP = new Set(["the","and","de","la","le","les","des","du","en","avec","pour","sac","lot","mini","new","air"]);
const UA = "Mozilla/5.0 (compatible; MaisonRipsCatalogueBot/1.0)";
const tokens = (name: string) => name.toLowerCase().split(/[^a-zà-ÿ0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));

async function fetchText(url: string, timeout = 9000): Promise<{url:string; text:string} | null> {
  try {
    const response = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,image/*,*/*", "accept-language": "fr-FR,fr;q=0.9,en;q=0.8" },
      redirect: "follow",
      signal: AbortSignal.timeout(timeout),
      cache: "no-store",
    });
    if (!response.ok) return null;
    return { url: response.url, text: await response.text() };
  } catch { return null; }
}

function unwrap(url: string) {
  try {
    const parsed = new URL(url, "https://duckduckgo.com");
    const target = parsed.searchParams.get("uddg");
    return target ? decodeURIComponent(target) : parsed.toString();
  } catch { return ""; }
}

function officialHost(url: string, domain: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === domain || host.endsWith("." + domain);
  } catch { return false; }
}

async function findOfficialImage(brand: string, name: string): Promise<string | null> {
  const domain = DOMAINS[brand];
  if (!domain) return null;
  const search = await fetchText("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(`${brand} ${name} site:${domain}`), 10000);
  if (!search) return null;
  const candidates = [...search.text.matchAll(/<a[^>]+class=["']result__a["'][^>]+href=["']([^"']+)["']/gi)]
    .map((m) => unwrap(m[1]))
    .filter((url) => officialHost(url, domain));
  const nameTokens = tokens(name);
  for (const pageUrl of candidates.slice(0, 4)) {
    const page = await fetchText(pageUrl);
    if (!page) continue;
    const lower = page.text.toLowerCase();
    if (nameTokens.length && !nameTokens.some((word) => lower.includes(word))) continue;
    const meta = [
      /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
      /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    ];
    for (const pattern of meta) {
      const match = page.text.match(pattern);
      if (!match) continue;
      try {
        const imageUrl = new URL(match[1].replace(/&amp;/g, "&"), page.url);
        if (imageUrl.protocol !== "https:" || /logo|sprite|placeholder|icon/i.test(imageUrl.pathname)) continue;
        return imageUrl.toString();
      } catch {}
    }
  }
  return null;
}

/** Processes a small, repeatable slice so the admin UI can safely repair a large catalogue. */
export async function repairOfficialProductImages(offset: number, take = 6) {
  const products = await prisma.product.findMany({
    include: { brand: true },
    orderBy: { slug: "asc" },
    skip: offset,
    take,
  });
  let updated = 0;
  let failed = 0;
  for (const product of products) {
    const imageUrl = await findOfficialImage(product.brand.name, product.name);
    if (!imageUrl) { failed++; continue; }
    await prisma.product.update({
      where: { id: product.id },
      data: { imageKeys: JSON.stringify([imageUrl]) },
    });
    updated++;
  }
  return { processed: products.length, updated, failed, nextOffset: offset + products.length };
}
