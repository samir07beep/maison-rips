import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { PrismaClient } from "@prisma/client";
import { FILLER } from "../lib/filler";
import { EXTRA } from "../lib/catalogue-extra";

const IMG: Record<string, string[]> = {
  sac: ["1584917865442-de89df76afd3","1548036328-c9fa89d128fa","1594223274512-ad4803739b7c","1591561954557-26941169b49e","1566150905458-1bf1fc113f0d","1601924994987-69e26d50dc26","1590874103328-eac38a683ce7"],
  montre: ["1523170335258-f5ed11844a49","1524805444758-089113d48a6d","1547996160-81dfa63595aa","1587836374828-4dbafa94cf0e","1612817288484-6f916006741a","1533139502658-0198f920d8e8"],
  basket: ["1542291026-7eec264c27ff","1600185365483-26d7a4cc7519","1595950653106-6c9ebd614d3a","1552346154-21d32810aba3","1594633312681-425c7b97ccd1","1608231387042-66d1773070a5"],
  acc: ["1511499767150-a48a237f0083","1572635196237-14b3f281503f","1611591437281-460bfbe1220a","1599643478518-a784e5dc4c8f","1522312346375-d1a52e2b99b3","1621072156002-e2fccdc0b176"],
  pret: ["1539533018447-63fcce2678e3","1544022613-e87ca75a784a","1608063615781-e2ef8c73d114"],
  casquette: ["1588850561407-ed78c282e89b","1521369909029-2afed882baee"],
};

const hash = (pw: string) => {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};

type Seed = [string, string, string, string, number, string, keyof typeof IMG, number];

const PRODUCTS: Seed[] = [
  ["casquette-heritage86","Casquette Heritage86","Nike","Accessoires",30,"Neuf","casquette",40],
  ["casquette-trefoil","Casquette Trefoil","Adidas","Accessoires",28,"Neuf","casquette",38],
  ["tote-essentials","Tote Essentials","Nike","Accessoires",42,"Neuf","sac",30],
  ["samba-og","Samba OG","Adidas","Baskets",95,"Neuf","basket",26],
  ["dunk-low","Dunk Low Retro","Nike","Baskets",110,"Neuf","basket",24],
  ["air-max-1","Air Max 1 '86 OG","Nike","Baskets",150,"Neuf","basket",18],
  ["new-balance-990v6","990v6 Made in USA","New Balance","Baskets",190,"Neuf","basket",16],
  ["yeezy-350","Yeezy Boost 350 V2","Adidas","Baskets",220,"Neuf","basket",12],
  ["jordan-1","Air Jordan 1 Retro High OG","Jordan","Baskets",175,"Neuf","basket",14],
  ["triple-s","Triple S","Balenciaga","Baskets",1090,"Excellent état","basket",6],
  ["lunettes-symbole","Lunettes Symbole","Prada","Accessoires",410,"Neuf","acc",9],
  ["lunettes-diorsignature","Lunettes DiorSignature S1I","Dior","Accessoires",495,"Neuf","acc",7],
  ["lunettes-5480h","Lunettes 5480H Papillon","Chanel","Accessoires",620,"Neuf","acc",5],
  ["ceinture-marmont","Ceinture GG Marmont","Gucci","Accessoires",495,"Neuf","acc",9],
  ["ceinture-cassandre","Ceinture Cassandre","Saint Laurent","Accessoires",450,"Neuf","acc",8],
  ["echarpe-vintage-check","Écharpe Vintage Check cachemire","Burberry","Accessoires",465,"Neuf","acc",8],
  ["carre-90","Carré 90 soie","Hermès","Accessoires",475,"Excellent état","acc",6],
  ["zippy","Porte-monnaie Zippy","Louis Vuitton","Accessoires",800,"Neuf","acc",7],
  ["doudoune-cardere","Doudoune courte Cardere","Moncler","Prêt-à-porter",1950,"Neuf","pret",4],
  ["doudoune-maya","Doudoune Maya 70","Moncler","Prêt-à-porter",1760,"Neuf","pret",4],
  ["trench-kensington","Trench Kensington Heritage","Burberry","Prêt-à-porter",2460,"Neuf","pret",3],
  ["re-edition-2005","Re-Edition 2005 Re-Nylon","Prada","Sacs",1570,"Neuf","sac",5],
  ["ophidia-mini","Mini sac Ophidia GG","Gucci","Sacs",1230,"Neuf","sac",4],
  ["neverfull-mm","Neverfull MM Monogram","Louis Vuitton","Sacs",1930,"Neuf","sac",3],
  ["speedy-20","Speedy Bandoulière 20","Louis Vuitton","Sacs",2080,"Neuf","sac",3],
  ["marmont-small","Petit sac GG Marmont","Gucci","Sacs",2380,"Neuf","sac",2],
  ["kate-99","Sac chaîne Kate 99","Saint Laurent","Sacs",2560,"Neuf","sac",2],
  ["le-cagole","Le Cagole XS","Balenciaga","Sacs",2460,"Neuf","sac",2],
  ["horsebit-1955","Sac Horsebit 1955","Gucci","Sacs",3710,"Excellent état","sac",2],
  ["galleria","Galleria Saffiano Medium","Prada","Sacs",3990,"Excellent état","sac",2],
  ["saddle","Sac Saddle avec bandoulière","Dior","Sacs",4180,"Excellent état","sac",2],
  ["lady-dior-mini","Lady Dior Mini","Dior","Sacs",5800,"Excellent état","sac",1],
  ["chanel-19","Sac Chanel 19","Chanel","Sacs",7220,"Excellent état","sac",1],
  ["classic-flap","Classic Flap Medium agneau","Chanel","Sacs",10260,"Excellent état","sac",1],
  ["birkin-25","Birkin 25 Togo","Hermès","Sacs",9880,"Excellent état","sac",1],
  ["kelly-25","Kelly 25 Epsom","Hermès","Sacs",11300,"Excellent état","sac",1],
  ["keepall-50","Keepall Bandoulière 50","Louis Vuitton","Sacs",2040,"Excellent état","sac",2],
  ["tank-must","Tank Must Large acier","Cartier","Montres",2990,"Excellent état","montre",2],
  ["santos-medium","Santos de Cartier Medium","Cartier","Montres",7080,"Excellent état","montre",1],
  ["speedmaster","Speedmaster Moonwatch 3861","Omega","Montres",7410,"Excellent état","montre",1],
  ["seamaster","Seamaster Diver 300M","Omega","Montres",5990,"Excellent état","montre",1],
  ["carrera","Carrera Chronographe 42","TAG Heuer","Montres",6130,"Excellent état","montre",1],
  ["monaco","Monaco Calibre 11","TAG Heuer","Montres",7650,"Excellent état","montre",1],
  ["datejust-36","Datejust 36 126200","Rolex","Montres",8270,"Excellent état","montre",1],
  ["submariner","Submariner Date 126610LN","Rolex","Montres",9740,"Excellent état","montre",1],
  ["royal-oak","Royal Oak 15500ST","Audemars Piguet","Montres",27460,"Excellent état","montre",1],
  ["juste-un-clou","Bracelet Juste un Clou","Cartier","Joaillerie",7510,"Excellent état","acc",1],
];

const PACKS = [
  { slug:"essentiel", name:"L'Essentiel", tier:"Entrée", tagline:"L'introduction. Petite maroquinerie, casquettes et souliers d'entrée.", priceCents:4500, artKey:"acc",
    w:{ "casquette-heritage86":24,"casquette-trefoil":21,"tote-essentials":16,"samba-og":12,"dunk-low":10,"air-max-1":7,"new-balance-990v6":6,"yeezy-350":4,"jordan-1":3,"lunettes-symbole":1.2,"ceinture-marmont":0.9,"ceinture-cassandre":0.7,"echarpe-vintage-check":0.6,"zippy":0.25,"carre-90":0.15 } },
  { slug:"signature", name:"La Signature", tier:"Signature", tagline:"Le classique de la maison. Portefeuilles, ceintures, écharpes et outerwear.", priceCents:13900, artKey:"pret",
    w:{ "samba-og":26,"dunk-low":22,"air-max-1":18,"new-balance-990v6":14,"yeezy-350":11,"jordan-1":9,"zippy":6,"ceinture-marmont":5,"ceinture-cassandre":4,"echarpe-vintage-check":3.4,"lunettes-symbole":2.6,"carre-90":1.8,"lunettes-diorsignature":1.3,"lunettes-5480h":0.8,"doudoune-cardere":0.9,"ophidia-mini":0.5,"re-edition-2005":0.3,"marmont-small":0.2,"trench-kensington":0.12,"neverfull-mm":0.08 } },
  { slug:"icone", name:"L'Icône", tier:"Icône", tagline:"Là où la maison devient sérieuse. Sacs structurés, soie et acier.", priceCents:27900, artKey:"sac",
    w:{ "triple-s":9,"zippy":6,"ceinture-marmont":5,"ceinture-cassandre":4.5,"lunettes-diorsignature":3.5,"lunettes-5480h":2.5,"carre-90":2.5,"lunettes-symbole":2.5,"ophidia-mini":6,"re-edition-2005":4,"marmont-small":3,"neverfull-mm":2.6,"kate-99":2.2,"le-cagole":1.9,"speedy-20":1.5,"horsebit-1955":1.1,"keepall-50":1,"trench-kensington":1.4,"doudoune-maya":1.4,"doudoune-cardere":1.6,"tank-must":1,"speedmaster":0.35,"datejust-36":0.22,"submariner":0.13,"royal-oak":0.05,"lady-dior-mini":0.6,"galleria":0.6,"saddle":0.35,"chanel-19":0.2,"classic-flap":0.09,"birkin-25":0.05,"kelly-25":0.04,"santos-medium":0.18,"seamaster":0.2,"carrera":0.2,"monaco":0.14,"juste-un-clou":0.12 } },
  { slug:"elite", name:"L'Élite", tier:"Élite", tagline:"Haute horlogerie et sacs icônes. Des enveloppes qui comptent.", priceCents:55900, artKey:"montre",
    w:{ "trench-kensington":7,"doudoune-maya":7,"doudoune-cardere":7,"re-edition-2005":8,"ophidia-mini":7,"neverfull-mm":6,"speedy-20":5,"marmont-small":5,"kate-99":4.5,"le-cagole":4,"horsebit-1955":3.5,"keepall-50":3,"galleria":2.6,"saddle":2.2,"lady-dior-mini":1.6,"chanel-19":1.1,"classic-flap":0.6,"birkin-25":0.35,"kelly-25":0.28,"tank-must":5,"santos-medium":3,"speedmaster":2.6,"seamaster":2.2,"carrera":2,"monaco":1.4,"datejust-36":1.5,"submariner":0.9,"royal-oak":0.25,"juste-un-clou":2 } },
  { slug:"royale", name:"La Royale", tier:"Royale", tagline:"Le coffre. Birkin, Kelly, Royal Oak, Submariner — allocations à l'unité.", priceCents:139900, artKey:"montre",
    w:{ "galleria":9,"saddle":8,"lady-dior-mini":7,"chanel-19":5.5,"classic-flap":3.6,"birkin-25":2.4,"kelly-25":2,"horsebit-1955":7,"keepall-50":6,"juste-un-clou":5,"tank-must":6,"santos-medium":5,"speedmaster":4.4,"seamaster":3.6,"carrera":3.2,"monaco":2.4,"datejust-36":2.6,"submariner":1.6,"royal-oak":0.6 } },
];

export async function runSeed(prisma: PrismaClient) {
  let cursor = 0;
  const local = (slug: string) => {
    for (const ext of ["jpg", "jpeg", "png", "webp"]) {
      const rel = `/products/${slug}.${ext}`;
      if (fs.existsSync(path.join(process.cwd(), "public", rel))) return rel;
    }
    return null;
  };
  const imgs = (k: keyof typeof IMG, slug: string) => {
    const pool = IMG[k];
    const out = [0, 1, 2].map((i) => pool[(cursor + i) % pool.length]);
    cursor += 3;
    const own = local(slug);
    return JSON.stringify(own ? [own, ...out] : out);
  };

  await prisma.shipment.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.item.deleteMany();
  await prisma.order.deleteMany();
  await prisma.packItem.deleteMany();
  await prisma.pack.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({
    data: { email: "admin@maison-rips.fr", name: "Bureau", passwordHash: hash("maison-rips"), role: "ADMIN", balanceCents: 500000 },
  });

  await prisma.user.create({
    data: {
      email: "client@maison-rips.fr", name: "Camille Aubert", passwordHash: hash("demonstration"), balanceCents: 60000,
      transactions: { create: { type: "CREDIT", amountCents: 60000, note: "Crédit de bienvenue" } },
    },
  });

  const brands = new Map<string, string>();
  for (const p of PRODUCTS) {
    if (!brands.has(p[2])) {
      const b = await prisma.brand.create({ data: { name: p[2] } });
      brands.set(p[2], b.id);
    }
  }

  const ids = new Map<string, string>();
  for (const [slug, name, brand, cat, eur, cond, pool, stock] of PRODUCTS) {
    const p = await prisma.product.create({
      data: {
        slug, name, category: cat, condition: cond,
        priceCents: Math.round(eur * 100), costCents: Math.round(eur * 100 * 0.62),
        stock, imageKeys: imgs(pool, slug), brandId: brands.get(brand)!,
      },
    });
    ids.set(slug, p.id);
  }

  for (const pack of PACKS) {
    await prisma.pack.create({
      data: {
        slug: pack.slug, name: pack.name, tier: pack.tier, tagline: pack.tagline,
        priceCents: pack.priceCents, artKey: pack.artKey,
        items: { create: Object.entries(pack.w).map(([slug, weight]) => ({ productId: ids.get(slug)!, weight })) },
      },
    });
  }

  for (const slug of ["neverfull-mm", "lunettes-5480h", "tank-must"]) {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (product) {
      await prisma.listing.create({
        data: { productId: product.id, sellerId: admin.id, priceCents: Math.round(product.priceCents * 0.88) },
      });
    }
  }

  return { products: PRODUCTS.length, packs: PACKS.length };
}
