import { PrismaClient } from "@prisma/client";
import { runSeed } from "./seed-core";
const prisma = new PrismaClient();
(async () => {
  const [packs, products] = await Promise.all([prisma.pack.count(), prisma.product.count()]);
  if (packs > 0 || products > 0) { console.log("Catalogue présent — seed ignoré."); return; }
  const r = await runSeed(prisma);
  console.log(`✓ ${r.products} pièces, ${r.packs} paquets.`);
})().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
