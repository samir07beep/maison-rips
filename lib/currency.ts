import { cookies } from "next/headers";
import type { Currency } from "./format";

export async function getCurrency(): Promise<Currency> {
  const v = (await cookies()).get("mr_cur")?.value;
  return v === "USD" || v === "CAD" ? v : "EUR";
}
