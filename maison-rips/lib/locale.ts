import "server-only";
import { cookies } from "next/headers";
import { translator, type Locale } from "./i18n";

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get("mr_lang")?.value;
  return v === "en" ? "en" : "fr";
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: translator(locale) };
}
