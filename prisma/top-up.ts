import { PrismaClient } from "@prisma/client";
import { runTopUp } from "./seed-core";

const prisma = new PrismaClient();

runTopUp(prisma)
  .then((result) => console.log(`Catalogue enrichi : ${result.products} produits, ${result.packs} boxes.`))
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
