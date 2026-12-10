import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and a unique ADMIN_PASSWORD (12+ characters).");
  }

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      name: process.env.ADMIN_NAME?.trim() || "Administrateur",
      passwordHash: hashPassword(password),
      role: "ADMIN",
      suspended: false,
      balanceCents: 0,
    },
    create: {
      email,
      name: process.env.ADMIN_NAME?.trim() || "Administrateur",
      passwordHash: hashPassword(password),
      role: "ADMIN",
      balanceCents: 0,
    },
  });

  if (email !== "admin@maison-rips.fr") {
    const legacy = await prisma.user.findUnique({ where: { email: "admin@maison-rips.fr" } });
    if (legacy?.role === "ADMIN") {
      await prisma.user.update({
        where: { id: legacy.id },
        data: {
          suspended: true,
          balanceCents: 0,
          passwordHash: hashPassword(crypto.randomBytes(48).toString("hex")),
        },
      });
    }
  }

  console.log(`Administrator ready: ${admin.email}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
