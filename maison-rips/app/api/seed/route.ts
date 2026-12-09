import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runSeed } from "@/prisma/seed-core";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const token = process.env.SEED_TOKEN;
  if (!token) return NextResponse.json({ error: "SEED_TOKEN absent" }, { status: 500 });
  const given = req.headers.get("x-seed-token") ?? new URL(req.url).searchParams.get("token");
  if (given !== token) return NextResponse.json({ error: "token invalide" }, { status: 401 });
  const force = new URL(req.url).searchParams.get("force") === "1";
  const [packs, products] = await Promise.all([prisma.pack.count(), prisma.product.count()]);
  if (!force && (packs > 0 || products > 0)) return NextResponse.json({ seeded: false, packs, products });
  const r = await runSeed(prisma);
  return NextResponse.json({ seeded: true, ...r });
}
