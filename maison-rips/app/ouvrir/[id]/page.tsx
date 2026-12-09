import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { getCurrency } from "@/lib/currency";
import { candidates } from "@/lib/images";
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

  return (
    <RevealStage
      orderId={order.id}
      packName={order.pack.name}
      product={{ ...product, brand: product.brand.name }}
      srcs={candidates(product.imageKeys)}
      packPriceCents={order.priceCents}
      buybackCents={Math.round(product.priceCents * (await buybackRate()))}
      currency={currency}
    />
  );
}
