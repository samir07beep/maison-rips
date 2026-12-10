const CDN = "https://imgix.hypedrop.com/";

const BOX: Record<string, string> = {
  acc: "HypeDrop_GREAT-EGGSPECTATIONS.png",
  pret: "images/HypeDrop_Setup%20booster_Box_Design_Export.png",
  sac: "images/boxes/HypeDrop_SNOW.png",
  montre: "HypeDrop_Box_Bland_Export.png",
  default: "HypeDrop_Minecraft.png",
};

const LEGACY_ART: Record<string, string> = {
  essentiel: "/boxes/essentiel.svg",
  signature: "/boxes/signature.svg",
  icone: "/boxes/icone.svg",
  elite: "/boxes/elite.svg",
  royale: "/boxes/royale.svg",
};

export function boxArt(key: string, w = 700, slug?: string) {
  if (slug && LEGACY_ART[slug]) return LEGACY_ART[slug];
  if (key.startsWith("http") || key.startsWith("/")) return key;
  return `${CDN}${BOX[key] ?? BOX.default}?auto=format&w=${w}`;
}
