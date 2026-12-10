import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type IpN = {
  payment_id?: number | string;
  invoice_id?: number | string | null;
  order_id?: string | null;
  payment_status?: string;
  price_amount?: number | string;
  price_currency?: string;
};

function sortRecursively(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortRecursively);
  if (value && typeof value === "object") {
    const source = value as Record<string, unknown>;
    return Object.keys(source).sort().reduce<Record<string, unknown>>((result, key) => {
      result[key] = sortRecursively(source[key]);
      return result;
    }, {});
  }
  return value;
}

function validSignature(payload: IpN, signature: string, secret: string) {
  const canonical = JSON.stringify(sortRecursively(payload));
  const expected = createHmac("sha512", secret).update(canonical).digest("hex");
  const actualBuffer = Buffer.from(signature.toLowerCase(), "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function POST(request: Request) {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET;
  const signature = request.headers.get("x-nowpayments-sig");
  if (!secret || !signature) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 400 });
  }

  let payload: IpN;
  try {
    payload = await request.json() as IpN;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!validSignature(payload, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const orderId = String(payload.order_id || "");
  const invoiceId = String(payload.invoice_id || "");
  const paymentStatus = String(payload.payment_status || "").toLowerCase();
  const paymentId = payload.payment_id == null ? null : String(payload.payment_id);

  if (!orderId || !paymentStatus) {
    return NextResponse.json({ error: "Payment reference is incomplete." }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({ where: { id: orderId } });
  if (!payment || (invoiceId && payment.providerInvoiceId !== invoiceId)) {
    return NextResponse.json({ error: "Payment reference does not match." }, { status: 400 });
  }

  if (paymentStatus === "finished") {
    const amountCents = Math.round(Number(payload.price_amount) * 100);
    const currency = String(payload.price_currency || "").toLowerCase();
    if (!Number.isSafeInteger(amountCents) || amountCents !== payment.amountCents || currency !== payment.currency) {
      return NextResponse.json({ error: "Paid amount does not match invoice." }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: { in: ["PENDING", "PARTIALLY_PAID"] } },
        data: {
          status: "PAID",
          paidAt: new Date(),
          ...(paymentId ? { providerPaymentId: paymentId } : {}),
        },
      });
      if (claimed.count !== 1) return;
      await tx.user.update({
        where: { id: payment.userId },
        data: { balanceCents: { increment: payment.amountCents } },
      });
      await tx.transaction.create({
        data: {
          userId: payment.userId,
          type: "CREDIT",
          amountCents: payment.amountCents,
          note: "Recharge crypto · NOWPayments",
        },
      });
    });
  } else if (paymentStatus === "partially_paid") {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: { status: "PARTIALLY_PAID", ...(paymentId ? { providerPaymentId: paymentId } : {}) },
    });
  } else if (["failed", "expired", "refunded"].includes(paymentStatus)) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: { in: ["PENDING", "PARTIALLY_PAID"] } },
      data: {
        status: paymentStatus.toUpperCase(),
        ...(paymentId ? { providerPaymentId: paymentId } : {}),
      },
    });
  }

  return NextResponse.json({ received: true });
}
