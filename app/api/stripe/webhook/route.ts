import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "Webhook not configured." }, { status: 400 });

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await prisma.payment.updateMany({
      where: { checkoutSessionId: session.id, status: "PENDING" },
      data: { status: "FAILED" },
    });
    return NextResponse.json({ received: true });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status !== "paid") return NextResponse.json({ received: true });

    const paymentId = session.metadata?.paymentId;
    const userId = session.metadata?.userId;
    if (!paymentId || !userId || !session.id || !session.amount_total || !session.currency) {
      return NextResponse.json({ error: "Payment metadata incomplete." }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.userId !== userId || payment.checkoutSessionId !== session.id ||
        payment.amountCents !== session.amount_total || payment.currency !== session.currency.toLowerCase()) {
      return NextResponse.json({ error: "Payment does not match pending checkout." }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "PAID", paidAt: new Date() },
      });
      if (claimed.count !== 1) return;
      await tx.user.update({ where: { id: payment.userId }, data: { balanceCents: { increment: payment.amountCents } } });
      await tx.transaction.create({
        data: {
          userId: payment.userId,
          type: "CREDIT",
          amountCents: payment.amountCents,
          note: `Recharge Stripe · ${payment.currency.toUpperCase()}`,
        },
      });
    });
  }

  return NextResponse.json({ received: true });
}
