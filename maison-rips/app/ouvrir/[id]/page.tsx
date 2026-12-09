import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { candidates } from "@/lib/images";
import { packOdds } from "@/lib/allocation";
import { buybackRate } from "@/lib/settings";
import RevealStage from "@/components/RevealStage";

export default async function OpenPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/connexion");

  const order = await prisma.order.findUnique({ where: { id }, include: { pack: true } });
  if (!order || order.userId !== user.id || !order.productId) notFound();

  const product = await prisma.product.findUnique({ where: { id: order.productId }, include: { brand: true } });
  if (!product) notFound();

  const currency = await getCurrency();
  const odds = await packOdds(order.packId);
  const pool = odds.rows.filter((r) => r.stock > 0);
  const pick = () => pool[Math.floor(Math.random() * pool.length)] ?? odds.rows[0];
  const reel = Array.from({ length: 48 }, () => {
    const it = pick();
    return { name: it.name, brand: it.brand, rarity: it.rarity, priceCents: it.priceCents, srcs: candidates("[]") };
  });
  const winnerIndex = 39;
  const winRow = odds.rows.find((r) => r.name === product.name);
  if (winRow) reel[winnerIndex] = { name: winRow.name, brand: winRow.brand, rarity: winRow.rarity, priceCents: winRow.priceCents, srcs: candidates("[]") };

  return (
    <RevealStage
      orderId={order.id}
      packName={order.pack.name}
      product={{ ...product, brand: product.brand.name }}
      srcs={candidates(product.imageKeys)}
      packPriceCents={order.priceCents}
      buybackCents={Math.round(product.priceCents * (await buybackRate()))}
      currency={currency}
      reel={reel}
      winnerIndex={winnerIndex}
    />
  );
}
