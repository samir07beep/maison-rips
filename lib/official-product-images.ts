import "server-only";
import { prisma } from "@/lib/db";

const DOMAINS: Record<string, string[]> = {
  Nike:["nike.com"], Adidas:["adidas.com"], "New Balance":["newbalance.com"], Jordan:["nike.com"],
  Balenciaga:["balenciaga.com"], Prada:["prada.com"], Dior:["dior.com"], Chanel:["chanel.com"],
  Gucci:["gucci.com"], "Saint Laurent":["ysl.com"], Burberry:["burberry.com"], Hermès:["hermes.com"],
  "Louis Vuitton":["louisvuitton.com"], Moncler:["moncler.com"], Cartier:["cartier.com"],
  Omega:["omegawatches.com"], "TAG Heuer":["tagheuer.com"], Rolex:["rolex.com"],
  "Audemars Piguet":["audemarspiguet.com"], "Patek Philippe":["patek.com"], Tissot:["tissotwatches.com"],
  Seiko:["seikowatches.com"], Casio:["casio.com"], "Van Cleef & Arpels":["vancleefarpels.com"],
  "Tiffany & Co.":["tiffany.com"], Coach:["coach.com"], Celine:["celine.com"],
  "Ray-Ban":["ray-ban.com"], Carhartt:["carhartt.com"], "New Era":["neweracap.com","newera.com"],
  Salomon:["salomon.com"], "Max Mara":["maxmara.com"], Lacoste:["lacoste.com"],
  "Ralph Lauren":["ralphlauren.com"], Pokémon:["pokemon.com"], Magic:["magic.wizards.com"],
  "Bandai Namco":["bandainamcoent.com"], Sega:["sega.com"], Team17:["team17.com"],
  Codemasters:["ea.com"], EA:["ea.com"], Bethesda:["bethesda.net"],
  "Square Enix":["square-enix-games.com","square-enix.com"], Microsoft:["microsoft.com"], Xbox:["xbox.com"],
  PlayStation:["playstation.com","direct.playstation.com"], PSN:["playstation.com","direct.playstation.com"],
  "Logitech G":["logitechg.com"],
  Sony:["sony.com"], Rockstar:["rockstargames.com"], "McDonald's":["mcdonalds.com"], Pepsi:["pepsi.com"],
  "7-Eleven":["7-eleven.com"], Kraft:["kraftheinz.com"], LEGO:["lego.com"], Jellycat:["jellycat.com"],
  Supreme:["supremenewyork.com"], Zegna:["zegna.com"], HypeDrop:["hypedrop.com"],
};

const PRODUCT_PAGE_OVERRIDES: Record<string, string> = {
  "logitech-g915-x": "https://www.logitechg.com/en-eu/shop/p/g915-x-wireless-mechanical-gaming-keyboard.920-012690",
  "logitech-pro-x-superlight-2": "https://www.logitechg.com/en-eu/shop/p/pro-x2-superlight-wireless-mouse.910-006638",
  "logitech-pro-x2-headset": "https://www.logitechg.com/en-eu/shop/p/pro-x-2-wireless-headset.981-001263",
  "logitech-g923": "https://www.logitechg.com/fr-fr/shop/p/g923-trueforce-sim-racing-wheel.941-000149",
  "playstation-5-pro": "https://www.playstation.com/en-gb/ps5/playstation-5-pro-console/",
};

const STOP = new Set(["the","and","de","la","le","les","des","du","en","avec","pour","sac","lot","mini","new","air","pour"]);
const UA = "Mozilla/5.0 (compatible; MaisonRipsCatalogueBot/2.0)";
const tokens = (name: string) => name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));

async function fetchText(url: string, timeout = 9000): Promise<{url:string; text:string} | null> {
  try {
    const response = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*", "accept-language": "fr-CA,fr;q=0.9,en-US;q=0.8,en;q=0.7" },
      redirect: "follow", signal: AbortSignal.timeout(timeout), cache: "no-store",
    });
    if (!response.ok) return null;
    return { url: response.url, text: await response.text() };
  } catch { return null; }
}

function decodeTarget(raw: string) {
  try {
    const decoded = raw.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/");
    const parsed = new URL(decoded, "https://www.google.com");
    const target = parsed.searchParams.get("uddg")
      || parsed.searchParams.get("url")
      || parsed.searchParams.get("q");
    if (target && /^https?:\/\//i.test(target)) return target;
    const bingTarget = parsed.searchParams.get("u") || "";
    if (bingTarget.startsWith("a1")) {
      const decodedBing = Buffer.from(bingTarget.slice(2), "base64url").toString("utf8");
      if (/^https?:\/\//i.test(decodedBing)) return decodedBing;
    }
    return parsed.toString();
  } catch { return ""; }
}
function officialHost(url: string, domains: string[]) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return domains.some((domain) => host === domain || host.endsWith("." + domain));
  } catch { return false; }
}
function resultLinks(html: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (raw: string) => {
    const url = decodeTarget(raw);
    if (!/^https?:\/\//i.test(url)) return;
    try {
      const parsed = new URL(url);
      if (["google.com", "www.google.com", "bing.com", "www.bing.com", "duckduckgo.com", "html.duckduckgo.com"].includes(parsed.hostname)) return;
      if (!seen.has(url)) { seen.add(url); out.push(url); }
    } catch {}
  };
  // Parse all anchors instead of depending on search-engine-specific class names.
  for (const match of html.matchAll(/<a\b([^>]*?)href=["']([^"']+)["']([^>]*)>/gi)) {
    const attrs = match[1] + " " + match[3];
    const href = match[2];
    if (/^https?:\/\//i.test(href) || /uddg=|\/url\?|result|b_algo|product/i.test(attrs + " " + href)) add(href);
  }
  // Bing can expose result URLs in escaped JSON-like payloads.
  for (const match of html.matchAll(/https?:\\?\/\\?\/[^"'<>\\\s]+/gi)) add(match[0].replace(/\\\//g, "/").replace(/&amp;/g, "&"));
  return out;
}
function pageImage(html: string, base: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const candidates: string[] = [];
  const attr = (tag: string, key: string) => {
    const m = tag.match(new RegExp("\\b" + key + "\\s*=\\s*([\"'])(.*?)\\1", "i"));
    return m?.[2]?.replace(/&amp;/g, "&") || "";
  };
  for (const tag of tags) {
    const property = (attr(tag, "property") || attr(tag, "name")).toLowerCase();
    if (["og:image", "og:image:secure_url", "twitter:image", "twitter:image:src"].includes(property)) {
      const value = attr(tag, "content");
      if (value) candidates.push(value);
    }
  }
  // Product structured data is more reliable than generic page thumbnails.
  for (const block of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(block[1].trim());
      const visit = (value: unknown) => {
        if (!value || typeof value !== "object") return;
        if (Array.isArray(value)) { value.forEach(visit); return; }
        const obj = value as Record<string, unknown>;
        const image = obj.image;
        if (typeof image === "string") candidates.push(image);
        else if (Array.isArray(image)) image.forEach((v) => { if (typeof v === "string") candidates.push(v); else visit(v); });
        else if (image && typeof image === "object") visit(image);
        if (obj["@graph"]) visit(obj["@graph"]);
        if (obj.itemListElement) visit(obj.itemListElement);
      };
      visit(parsed);
    } catch {}
  }
  for (const raw of candidates) {
    try {
      const u = new URL(raw, base);
      if (u.protocol === "https:" && !/logo|sprite|placeholder|favicon|icon|store_locator/i.test(u.pathname)) return u.toString();
    } catch {}
  }
  return null;
}
function relevantPage(html: string, name: string) {
  const wanted = tokens(name);
  if (!wanted.length) return true;
  const haystack = html.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const hits = wanted.filter((w) => haystack.includes(w)).length;
  return hits >= (wanted.length >= 4 ? 2 : 1);
}

async function findOfficialImage(brand: string, name: string, slug: string): Promise<string | null> {
  let domains = DOMAINS[brand] || [];
  if (slug === "gta-6-ps5" || /\b(ps5|psn)\b/i.test(name)) domains = [...new Set([...domains, "playstation.com", "direct.playstation.com"])];
  if (!domains.length) return null;
  const override = PRODUCT_PAGE_OVERRIDES[slug];
  if (override) {
    const page = await fetchText(override, 9000);
    if (page && officialHost(page.url, domains) && relevantPage(page.text, name)) {
      const image = pageImage(page.text, page.url);
      if (image) return image;
    }
  }
  const queries = domains.map((domain) => `${brand} ${name} site:${domain}`);
  // Try Bing and DuckDuckGo; only accept result URLs on the brand's official domains.
  const searches = await Promise.all([
    ...queries.map((q) => fetchText("https://www.bing.com/search?q=" + encodeURIComponent(q), 12000)),
    ...queries.map((q) => fetchText("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q), 12000)),
    ...queries.map((q) => fetchText("https://www.google.com/search?q=" + encodeURIComponent(q), 12000)),
  ]);
  const candidates = [...new Set(searches.flatMap((s) => s ? resultLinks(s.text) : []).filter((u) => officialHost(u, domains)))].slice(0, 3);
  const pages = await Promise.all(candidates.map((url) => fetchText(url, 7000)));
  for (const page of pages) {
    if (!page || !relevantPage(page.text, name)) continue;
    const image = pageImage(page.text, page.url);
    if (image) return image;
  }
  return null;
}

/** Checks official brand product pages and saves only their HTTPS product image URLs. */
export async function repairOfficialProductImages(offset: number, take = 2) {
  const products = await prisma.product.findMany({
    include: { brand: true }, orderBy: { slug: "asc" }, skip: offset, take,
  });
  let updated = 0;
  let failed = 0;
  for (const product of products) {
    const imageUrl = await findOfficialImage(product.brand.name, product.name, product.slug);
    if (!imageUrl) { failed++; continue; }
    await prisma.product.update({ where: { id: product.id }, data: { imageKeys: JSON.stringify([imageUrl]) } });
    updated++;
  }
  return { processed: products.length, updated, failed, nextOffset: offset + products.length };
}
