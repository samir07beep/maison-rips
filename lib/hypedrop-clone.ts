const C = "https://imgix.hypedrop.com/";
const V = "https://imgix.ancientgaming.io/images/";

/** Boxes reprises de HypeDrop : nom, palier, visuel, RTP. */
export const BOXES = [
  { slug: "budget-comeback", name: "Budget Comeback", tier: "Entrée", tagline: "Le retour du petit budget. Vouchers et pièces d'entrée.", artKey: `${C}images/HypeDrop_Budget%20comeback_Box_Design_Export.png`, rtp: 0.45 },
  { slug: "lucky-off", name: "Lucky Off", tier: "Entrée", tagline: "Petit prix, tout le catalogue. La porte d'entrée.", artKey: `${C}images/HypeDrop_Lucky%20off_Box_Design_Export.png`, rtp: 0.45 },
  { slug: "rivals", name: "Rivals", tier: "Entrée", tagline: "Duels de cartes et codes jeu.", artKey: `${C}HypeDrop_Box_Rivals_Export.png`, rtp: 0.44 },
  { slug: "take-a-flight", name: "Take a Flight", tier: "Signature", tagline: "Snacks, cartes, petits lots.", artKey: `${C}images/HypeDrop_Take%20a%20flight_Box_Design_Export.png`, rtp: 0.42 },
  { slug: "bland", name: "Bland", tier: "Signature", tagline: "Le quotidien bien fait.", artKey: `${C}HypeDrop_Box_Bland_Export.png`, rtp: 0.40 },
  { slug: "simple-joys", name: "Simple Joys", tier: "Signature", tagline: "Ce qui fait plaisir sans se ruiner.", artKey: `${C}HypeDrop_Simple%20joys_Box_Design_Export.png`, rtp: 0.38 },
  { slug: "home-alone", name: "Home Alone", tier: "Icône", tagline: "Nostalgie, snacks et pièces collectors.", artKey: `${C}images/boxes/HypeDrop_Home-Alone%20new.png`, rtp: 0.38 },
  { slug: "minecraft", name: "Minecraft", tier: "Icône", tagline: "LEGO, codes jeu et goodies.", artKey: `${C}HypeDrop_Minecraft.png`, rtp: 0.38 },
  { slug: "setup-booster", name: "Setup Booster", tier: "Élite", tagline: "Périphériques et matériel de bureau.", artKey: `${C}images/HypeDrop_Setup%20booster_Box_Design_Export.png`, rtp: 0.34 },
  { slug: "snow", name: "Snow", tier: "Élite", tagline: "Blanc, froid, tranchant. Horlogerie et joaillerie.", artKey: `${C}images/boxes/HypeDrop_SNOW.png`, rtp: 0.33 },
  { slug: "great-eggspectations", name: "Great Eggspectations", tier: "Royale", category: "Cartes & collectibles", categories: ["Cartes", "Figurines", "Goodies"], tagline: "Le coffre. Pièces à l'unité.", artKey: `${C}HypeDrop_GREAT-EGGSPECTATIONS.png`, rtp: 0.30 },
  { slug: "sneaker-culture", name: "Sneaker Culture", tier: "Entrée", category: "Sneakers", categories: ["Baskets"], tagline: "Sneakers, éditions iconiques et accessoires de chaussure.", artKey: "/boxes/sneakers.svg", rtp: 0.48 },
  { slug: "streetwear-drop", name: "Streetwear Drop", tier: "Signature", category: "Streetwear", categories: ["Vêtement", "Prêt-à-porter", "Accessoires"], tagline: "Essentiels streetwear, pièces casual et accessoires.", artKey: "/boxes/streetwear.svg", rtp: 0.44 },
  { slug: "timepieces", name: "Timepieces", tier: "Élite", category: "Montres", categories: ["Montres"], tagline: "Montres sport, classiques et belles complications.", artKey: "/boxes/watches.svg", rtp: 0.38 },
  { slug: "leather-atelier", name: "Leather Atelier", tier: "Icône", category: "Maroquinerie", categories: ["Sacs"], tagline: "Sacs, pochettes et maroquinerie de maisons.", artKey: "/boxes/leather.svg", rtp: 0.40 },
  { slug: "fine-jewels", name: "Fine Jewels", tier: "Royale", category: "Joaillerie", categories: ["Joaillerie"], tagline: "Bijoux, bracelets et pièces précieuses.", artKey: "/boxes/jewelry.svg", rtp: 0.32 },
  { slug: "tech-gaming", name: "Tech & Gaming", tier: "Signature", category: "Tech & gaming", categories: ["Jeu", "Goodies"], tagline: "Gaming, codes numériques et accessoires tech.", artKey: "/boxes/tech.svg", rtp: 0.43 },
  { slug: "collector-club", name: "Collector Club", tier: "Icône", category: "Collectibles", categories: ["Cartes", "Figurines", "Goodies"], tagline: "Cartes à collectionner, figurines et objets de collection.", artKey: "/boxes/collectibles.svg", rtp: 0.39 },
  { slug: "daily-essentials", name: "Daily Essentials", tier: "Entrée", category: "Accessoires", categories: ["Accessoires", "Accessoire"], tagline: "Petits accessoires et essentiels du quotidien.", artKey: "/boxes/accessories.svg", rtp: 0.48 },
  { slug: "lifestyle-edit", name: "Lifestyle Edit", tier: "Signature", category: "Lifestyle", categories: ["Snack", "Vêtement", "Prêt-à-porter", "Goodies"], tagline: "Objets lifestyle, vêtements et idées cadeaux.", artKey: "/boxes/lifestyle.svg", rtp: 0.43 },
  { slug: "tech-vault", name: "Tech Vault", tier: "Icône", category: "Tech & gaming", categories: ["Jeu", "Goodies", "Accessoire"], tagline: "Sélection gaming et accessoires technologiques.", artKey: "/box-art/tech-vault.svg", rtp: 0.38 },
  { slug: "street-culture", name: "Street Culture", tier: "Signature", category: "Streetwear", categories: ["Vêtement", "Prêt-à-porter", "Accessoires", "Goodies"], tagline: "Pièces streetwear et essentiels urbains.", artKey: "/box-art/street-culture.svg", rtp: 0.42 },
  { slug: "tcg-collectors", name: "TCG Collectors", tier: "Icône", category: "Cartes & collectibles", categories: ["Cartes", "Figurines", "Goodies"], tagline: "Cartes à collectionner et objets collectors.", artKey: "/box-art/tcg-collectors.svg", rtp: 0.38 },
];


/**
 * Affectations thématiques strictes. Les slugs sont des exceptions explicites :
 * ils évitent qu'une catégorie générique (ex. Goodies) fasse entrer un article hors thème.
 */
export const PRODUCT_SLUGS_BY_BOX: Record<string, string[]> = {
  "home-alone": ["home-alone-dlc", "lego-home-alone-21330"],
  "minecraft": ["minecraft-dungeons", "minecraft-w10", "lego-minecraft", "mcdonalds-sauce"],
  "sneaker-culture": ["sticker-logo", "sticker-set", "lacets-premium", "semelles", "chaussettes-run", "chaussettes-trio", "chaussettes-crew-trio", "chaussettes-sport-trio", "socks-court", "socks-arch"],
  "fine-jewels": ["bracelet-clou-fin", "bague-coco-crush", "boucles-oreilles-perles", "collier-alhambra", "bracelet-cordon-h", "bracelet-cordon", "bracelet-acier", "bague-argent", "collier-chaine", "boucles-clou"],
  "budget-comeback": ["voucher-003", "voucher-005", "voucher-025", "voucher-050", "voucher-100", "voucher-250", "voucher-400", "voucher-500", "voucher-1000", "voucher-1250"],
  "lucky-off": ["voucher-050", "voucher-100", "voucher-250", "voucher-400", "voucher-500", "voucher-1000", "voucher-1250"],
  "take-a-flight": ["pepsi-bottle", "canada-dry", "kraft-mac", "mcdonalds-sauce", "mtg-marshmallow", "mamoswine-ex", "dudunsparce-ex", "bellibolt-ex", "iron-leaves", "spike-energy", "amarys-sv", "sylveon-tech-sticker", "sylveon-mini-tin", "coal-bag", "cup-pink"],
  "setup-booster": ["logitech-g915-x", "logitech-pro-x-superlight-2", "logitech-pro-x2-headset", "logitech-g923"],
  "great-eggspectations": ["mtg-marshmallow", "mamoswine-ex", "dudunsparce-ex", "bellibolt-ex", "iron-leaves", "spike-energy", "amarys-sv", "sylveon-tech-sticker", "sylveon-mini-tin", "lego-minecraft", "jellycat-egg", "charizard-ex-super-premium"],
  "collector-club": ["mtg-marshmallow", "mamoswine-ex", "dudunsparce-ex", "bellibolt-ex", "iron-leaves", "spike-energy", "amarys-sv", "sylveon-tech-sticker", "sylveon-mini-tin", "lego-minecraft", "jellycat-egg", "charizard-ex-super-premium"],
  "tcg-collectors": ["mtg-marshmallow", "mamoswine-ex", "dudunsparce-ex", "bellibolt-ex", "iron-leaves", "spike-energy", "amarys-sv", "sylveon-tech-sticker", "sylveon-mini-tin", "charizard-ex-super-premium"],
  "tech-gaming": ["rad-steam", "endless-space", "escapists-2", "dirt-rally", "simcity-4", "evil-within", "tomb-raider", "minecraft-dungeons", "minecraft-w10", "game-pass-1m", "gta-6-ps5", "logitech-g915-x", "logitech-pro-x-superlight-2", "logitech-pro-x2-headset"],
  "tech-vault": ["rad-steam", "endless-space", "escapists-2", "dirt-rally", "simcity-4", "evil-within", "tomb-raider", "minecraft-dungeons", "minecraft-w10", "game-pass-1m", "gta-6-ps5", "logitech-g915-x", "logitech-pro-x-superlight-2", "logitech-pro-x2-headset"],
  "tech-vault": ["playstation-5-pro", "logitech-g923", "logitech-g915-x", "logitech-pro-x-superlight-2", "logitech-pro-x2-headset"],
};

/** Prix publics fixes en centimes d'euro, définis individuellement par box. */
export const PRICE_BY_BOX_CENTS: Record<string, number> = {
  "budget-comeback": 599, "lucky-off": 699, "rivals": 849,
  "take-a-flight": 999, "bland": 1149, "simple-joys": 1399,
  "home-alone": 1799, "minecraft": 2299, "setup-booster": 4999,
  "snow": 7999, "great-eggspectations": 8999,
  "sneaker-culture": 1499, "streetwear-drop": 1899, "timepieces": 6999,
  "leather-atelier": 10999, "fine-jewels": 16999, "tech-gaming": 2999,
  "collector-club": 3999, "daily-essentials": 799, "lifestyle-edit": 2499,
  "tech-vault": 4999, "street-culture": 1899, "tcg-collectors": 3999,
};

/** Anciennes collections conservées en base : artwork et prix uniques. */
export const LEGACY_BOX_SETTINGS: Record<string, { priceCents: number; artKey: string }> = {
  essentiel: { priceCents: 3499, artKey: "/boxes/essentiel.svg" },
  signature: { priceCents: 5999, artKey: "/boxes/signature.svg" },
  icone: { priceCents: 12999, artKey: "/boxes/icone.svg" },
  elite: { priceCents: 24999, artKey: "/boxes/elite.svg" },
  royale: { priceCents: 49999, artKey: "/boxes/royale.svg" },
};

/** Produits relevés sur HypeDrop, avec leur visuel d'origine. */
export const ITEMS: [string, string, string, string, number, number, string][] = [
  ["voucher-003", "Voucher 0,03 €", "HypeDrop", "Voucher", 0.03, 240, `${V}HypeDrop_Voucher_Cents.png`],
  ["voucher-005", "Voucher 0,05 €", "HypeDrop", "Voucher", 0.05, 220, `${V}HypeDrop_Voucher_Cents.png`],
  ["voucher-025", "Voucher 0,25 €", "HypeDrop", "Voucher", 0.25, 200, `${V}HypeDrop_Voucher_Cents.png`],
  ["voucher-050", "Voucher 0,50 €", "HypeDrop", "Voucher", 0.5, 190, `${V}HypeDrop_Vouchers_0%2C25to1.png`],
  ["voucher-100", "Voucher 1 €", "HypeDrop", "Voucher", 1, 180, `${V}HypeDrop_Vouchers_0%2C25to1.png`],
  ["voucher-250", "Voucher 2,50 €", "HypeDrop", "Voucher", 2.5, 160, `${V}HypeDrop_Vouchers_1%2C25to3.png`],
  ["voucher-400", "Voucher 4 €", "HypeDrop", "Voucher", 4, 140, `${V}HypeDrop_Vouchers_3to10.png`],
  ["voucher-500", "Voucher 5 €", "HypeDrop", "Voucher", 5, 120, `${V}HypeDrop_Vouchers_3to10.png`],
  ["voucher-1000", "Voucher 10 €", "HypeDrop", "Voucher", 10, 90, `${V}HypeDrop_Vouchers_3to10.png`],
  ["voucher-1250", "Voucher 12,50 €", "HypeDrop", "Voucher", 12.5, 70, `${V}HypeDrop_Vouchers_3to10.png`],
  ["mtg-marshmallow", "Marshmallow - Terrifying Snowman - Ursula's Return", "Magic", "Cartes", 0.03, 150, `${C}Marshmallow%20-%20Terrifying%20Snowman%20-%20Ursula's%20Return%2051-204%20NM%20(English)%20high_quality.png`],
  ["mamoswine-ex", "Mamoswine ex - Journey Together 079/159", "Pokémon", "Cartes", 0.61, 170, `${C}Mamoswine%20ex%20Ultra%20Rare%20%23079%20SP%20(EN)%20high_quality.png`],
  ["dudunsparce-ex", "Dudunsparce ex - Journey Together 121/159", "Pokémon", "Cartes", 0.61, 170, `${C}Dudunsparce%20ex%20Ultra%20Rare%20%23121%20NM%20(EN)%20high_quality.png`],
  ["bellibolt-ex", "Iono's Bellibolt ex - Journey Together 172/159", "Pokémon", "Cartes", 2.5, 130, `${C}Iono's%20Bellibolt%20ex%20Full-Art%20%23172%20NM%20(EN)%20high_quality.png`],
  ["iron-leaves", "Iron Leaves ex - Prismatic Evolution 176/131", "Pokémon", "Cartes", 5.79, 100, `${C}images/Pokemon%20TCG%20Iron%20Leaves%20ex%20Secret%20Rare%20176-131%20NM%20(EN)%20high_quality.png`],
  ["spike-energy", "Spike Energy - Journey Together 190/159", "Pokémon", "Cartes", 7.99, 90, `${C}Spike%20Energy%20Gold%20Secret%20Rare%20%23190%20SP%20(EN)%20high_quality.png`],
  ["amarys-sv", "Amarys - Prismatic Evolution 170/131", "Pokémon", "Cartes", 16.49, 60, `${C}images/Pokemon%20TCG%20Amarys%20Special%20Illustration%20Rare%20170-134%20NM%20(EN)%20high_quality.png`],
  ["sylveon-tech-sticker", "Sylveon Tech Sticker Blister 3 Booster", "Pokémon", "Cartes", 59.99, 30, `${C}images/Pokemon%20TCG%20Sylveon%20Tech%20Sticker%20Collection%20high_quality.png`],
  ["sylveon-mini-tin", "Sylveon Mini Tin 2 Booster Pack", "Pokémon", "Cartes", 72.79, 25, `${C}images/Pok%C3%A9mon%20Sylveon%20Mini%20Tin%20high_quality.png`],
  ["rad-steam", "RAD Steam Digital Code", "Bandai Namco", "Jeu", 1.45, 160, `${C}RAD%20Steam%20Digital%20Code.png`],
  ["endless-space", "Endless Space Collection Steam Digital Code", "Sega", "Jeu", 1.99, 150, `${V}Endless%20Space%20Collection%20Steam%20Key%20GLOBAL.png`],
  ["escapists-2", "The Escapists 2 Steam Digital Code", "Team17", "Jeu", 4.49, 120, `${C}The%20Escapists%202%20Steam%20Digital%20Code.png`],
  ["dirt-rally", "DiRT Rally Steam Digital Code", "Codemasters", "Jeu", 5.49, 110, `${C}DiRT%20Rally%20Steam%20Digital%20Code.png`],
  ["simcity-4", "SimCity 4 Deluxe Edition Steam Digital Code", "EA", "Jeu", 6.79, 100, `${C}SimCity%204%20Deluxe%20Edition%20Steam%20Digital%20Code.png`],
  ["evil-within", "The Evil Within Steam Digital Code", "Bethesda", "Jeu", 7.99, 90, `${C}The%20Evil%20Within%20Steam%20Digital%20Code.png`],
  ["tomb-raider", "Shadow of the Tomb Raider Steam Digital Code", "Square Enix", "Jeu", 9.99, 80, `${C}Shadow%20of%20the%20Tomb%20Raider%20Steam%20Digital%20Code.png`],
  ["minecraft-dungeons", "Minecraft: Dungeons (PC) Microsoft Digital Code", "Microsoft", "Jeu", 11.99, 70, `${V}Minecraft%20Dungeons%20(PC)%20Microsoft%20Digital%20Code_low_quality.png`],
  ["minecraft-w10", "Minecraft: Windows 10 Edition", "Microsoft", "Jeu", 24.49, 55, `${C}Minecraft%20Windows%2010%20Edition%20Microsoft%20Digital%20Code.png`],
  ["game-pass-1m", "Xbox Game Pass Ultimate 1 mois", "Xbox", "Jeu", 24.82, 55, `${V}Xbox%20Game%20Pass%20Ultimate%201%20Month%20Xbox%20Live%20Digital%20Code.png`],
  ["gta-6-ps5", "GTA 6 PS5 PSN Digital Code", "Rockstar", "Jeu", 72.49, 25, `${C}GTA%206%20PS5%20PSN%20Digital%20Code%20(Standard%20Edition).png`],
  ["logitech-g915-x", "Logitech G915 X LIGHTSPEED Wireless Gaming Keyboard", "Logitech G", "Accessoire", 169.99, 8, ""],
  ["logitech-pro-x-superlight-2", "Logitech G PRO X SUPERLIGHT 2 Wireless Gaming Mouse", "Logitech G", "Accessoire", 104.99, 12, ""],
  ["logitech-pro-x2-headset", "Logitech G PRO X 2 LIGHTSPEED Wireless Gaming Headset", "Logitech G", "Accessoire", 159.99, 8, ""],
  ["logitech-g923", "Logitech G923 TRUEFORCE Racing Wheel", "Logitech G", "Accessoire", 259.99, 3, ""],
  ["playstation-5-pro", "PlayStation 5 Pro Console 2 TB", "PlayStation", "Jeu", 899.99, 2, ""],
  ["mcdonalds-sauce", "Nether Flame Sauce", "McDonald's", "Snack", 1, 180, `${C}images/McDonalds%20x%20Minecraft%20Nether%20Flame%20Sauce%20high_quality.png`],
  ["pepsi-bottle", "Pepsi-Cola Soda Bottle", "Pepsi", "Snack", 2.31, 160, `${C}Pepsi-Cola%20Soda%20Bottle.png`],
  ["jr-hamburger", "Jr. Hamburger", "McDonald's", "Snack", 2.99, 150, `${C}Jr.%20Hamburger%20high_quality.png`],
  ["canada-dry", "Canada Dry Ginger Ale", "7-Eleven", "Snack", 3, 150, `${C}Canada%20Dry%20Caffeine%20Free%20Ginger%20Ale%20Soda%20Bottle%20high_quality.png`],
  ["kraft-mac", "Kraft Mac & Cheese Deluxe Original Cheddar", "Kraft", "Snack", 6.49, 90, `${C}Kraft%20Mac%20%26%20Cheese%20Deluxe%20Original%20Cheddar%20Macaroni%20%26%20Cheese%20Box%20high_quality.png`],
  ["coal-bag", "Santa's Bag of Coal", "HypeDrop", "Goodies", 0.5, 200, `${C}images/Santa's%20Bag%20of%20Coal%20low_quality.png`],
  ["cup-pink", "Pink Plastic Glass", "HypeDrop", "Goodies", 1, 180, `${C}cup%20high_quality.png`],
  ["clothing-label", "Clothing Label", "Zegna", "Goodies", 1, 180, `${C}Clothing%20Label%20high_quality.png`],
  ["home-alone-dlc", "Home Alone Christmas Battle Plan (Digital Download)", "HypeDrop", "Goodies", 1.6, 140, `${C}Home%20Alone%20Christmas%20Battle%20Plan%20-%20Kevin%20McCallister%20Design%20(Digital%20Download).png`],
  ["lego-home-alone-21330", "LEGO Ideas Home Alone 21330", "LEGO", "Figurines", 299.99, 4, ""],
  ["charizard-ex-super-premium", "Pokémon TCG Charizard ex Super-Premium Collection", "Pokémon", "Cartes", 109.95, 8, ""],
  ["glasses-care", "Glasses Care Package", "Zegna", "Accessoire", 30, 45, `${C}Glasses%20Care%20Package%20high_quality.png`],
  ["nerf-takedown", "Nerf Rival Takedown Blaster", "Supreme", "Goodies", 129.99, 15, `${V}Supreme%20Nerf%20Rival%20Takedown%20Blaster.png`],
  ["lego-minecraft", "LEGO x Minecraft Steve and Baby Panda", "LEGO", "Figurines", 24.99, 40, `${C}Lego%20x%20Minecraft%20Steve%20and%20Baby%20Panda%20high_quality.png`],
  ["jellycat-egg", "Jellycat Amuseables Eggetha Egg and Lance Soldier", "Jellycat", "Figurines", 34.99, 30, `${C}images/Jellycat%20Amuseables%20Eggetha%20Egg%20and%20Lance%20Soldier%20high_quality.png`],
  ["tank-top-black", "Scoop Neck Tank Top Black", "Zegna", "Vêtement", 230.99, 12, `${C}Scoop%20Neck%20Tank%20Top%20Black%20high_quality.png`],
  ["melange-sweater", "Mélange Sweater Brown", "Zegna", "Vêtement", 1564.49, 6, `${C}M%C3%A9lange%20Sweater%20Brown%20high_quality.png`],
];

/** Prix plancher d'un article pour entrer dans une box. */
export const MIN_BY_BOX: Record<string, number> = {
  "budget-comeback": 0, "lucky-off": 0, "rivals": 0,
  "take-a-flight": 1, "bland": 1, "simple-joys": 1,
  "home-alone": 2, "minecraft": 2,
  "setup-booster": 8, "snow": 25, "great-eggspectations": 60,
};
