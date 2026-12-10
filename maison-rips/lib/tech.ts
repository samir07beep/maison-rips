import { dropImg } from "./hypedrop";

type Row = [slug: string, name: string, brand: string, cat: string, eur: number, stock: number];

const T: Row[] = [
  ["airpods-pro-2", "AirPods Pro 2", "Apple", "Tech", 279, 12],
  ["airpods-max", "AirPods Max", "Apple", "Tech", 579, 6],
  ["apple-watch-s10", "Apple Watch Series 10", "Apple", "Tech", 449, 8],
  ["iphone-16", "iPhone 16 128 Go", "Apple", "Tech", 969, 5],
  ["ipad-air-m2", "iPad Air M2", "Apple", "Tech", 719, 6],
  ["magic-keyboard", "Magic Keyboard", "Apple", "Tech", 119, 14],
  ["pencil-pro", "Apple Pencil Pro", "Apple", "Tech", 149, 12],
  ["magsafe-charger", "Chargeur MagSafe", "Apple", "Tech", 49, 30],
  ["airtag-pack", "AirTag lot de 4", "Apple", "Tech", 129, 16],
  ["galaxy-buds3", "Galaxy Buds3 Pro", "Samsung", "Tech", 249, 10],
  ["ps5-slim", "PlayStation 5 Slim", "Sony", "Gaming", 549, 4],
  ["dualsense", "Manette DualSense", "Sony", "Gaming", 74, 18],
  ["pulse-elite", "Casque Pulse Elite", "Sony", "Gaming", 149, 10],
  ["switch-oled", "Nintendo Switch OLED", "Nintendo", "Gaming", 349, 5],
  ["joy-con-pair", "Paire de Joy-Con", "Nintendo", "Gaming", 89, 12],
  ["xbox-series-s", "Xbox Series S", "Microsoft", "Gaming", 299, 4],
  ["jbl-charge-5", "Enceinte Charge 5", "JBL", "Audio", 189, 10],
  ["jbl-go-4", "Enceinte Go 4", "JBL", "Audio", 59, 22],
  ["sony-xm5", "Casque WH-1000XM5", "Sony", "Audio", 399, 7],
  ["bose-qc", "Casque QuietComfort", "Bose", "Audio", 349, 6],
  ["marshall-emberton", "Enceinte Emberton II", "Marshall", "Audio", 169, 9],
  ["dyson-supersonic", "Sèche-cheveux Supersonic", "Dyson", "Tech", 429, 4],
  ["dyson-airwrap", "Airwrap i.d.", "Dyson", "Tech", 599, 3],
  ["gopro-13", "GoPro HERO13", "GoPro", "Tech", 449, 4],
  ["insta-x4", "Caméra X4", "Insta360", "Tech", 549, 3],
  ["logitech-mx3", "Souris MX Master 3S", "Logitech", "Tech", 109, 11],
  ["keychron-k2", "Clavier K2 Pro", "Keychron", "Tech", 189, 7],
  ["lego-botanical", "LEGO Botanical", "LEGO", "Lifestyle", 49, 20],
  ["lego-technic", "LEGO Technic", "LEGO", "Lifestyle", 89, 14],
  ["stanley-quencher", "Gourde Quencher 1,2 L", "Stanley", "Lifestyle", 45, 24],
  ["kindle-paperwhite", "Kindle Paperwhite", "Amazon", "Tech", 159, 8],
  ["roborock-q7", "Robot aspirateur Q7", "Roborock", "Tech", 399, 3],
];

export const TECH = T.map(([slug, name, brand, cat, eur, stock]) => ({
  slug, name, brand, cat, eur, stock, imageKeys: JSON.stringify([dropImg(name)]),
}));
