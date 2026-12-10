export type Currency = "EUR" | "USD" | "CAD";

const RATES: Record<Currency, number> = { EUR: 1, USD: 1.09, CAD: 1.49 };
const LOCALES: Record<Currency, string> = { EUR: "fr-FR", USD: "en-US", CAD: "fr-CA" };

export function formatPrice(cents: number, currency: Currency = "EUR") {
  const value = (cents / 100) * RATES[currency];
  return new Intl.NumberFormat(LOCALES[currency], {
    style: "currency",
    currency,
    minimumFractionDigits: 2,\n    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(d: Date) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(d);
}

export const STATUS_LABEL: Record<string, string> = {
  KEPT: "Conservé",
  LISTED: "En vente",
  SOLD: "Revendu",
  SHIPPING: "Expédition",
  PENDING: "En attente",
};
