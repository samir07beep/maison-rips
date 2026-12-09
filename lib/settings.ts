import "server-only";
import { prisma } from "./db";

export async function getSetting(key: string, fallback: string) {
  const s = await prisma.setting.findUnique({ where: { key } });
  return s?.value ?? fallback;
}

export async function setSetting(key: string, value: string) {
  await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}

export async function buybackRate() {
  return Math.min(1, Math.max(0, Number(await getSetting("buybackRate", "62")) / 100));
}
