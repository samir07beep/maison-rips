import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  // Prevent spreadsheet formula execution for catalogue text fields.
  if (/^[=+@\\-\\t\\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const products = await prisma.product.findMany({
    include: { brand: true },
    orderBy: [{ brand: { name: "asc" } }, { name: "asc" }],
  });

  const rows = [
    ["id", "slug", "name", "brand", "category", "condition", "rarity", "priceCents", "costCents", "stock", "imageKeys"],
    ...products.map((p) => [
      p.id, p.slug, p.name, p.brand.name, p.category, p.condition,
      p.rarity, p.priceCents, p.costCents, p.stock, p.imageKeys,
    ]),
  ];
  const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="maison-rips-catalogue.csv"',
      "Cache-Control": "no-store",
    },
  });
}
