"use client";

import { routing, type Locale } from "@/i18n/routing";

const COOKIE = "NEXT_LOCALE";

/** Запам'ятовує вибір мови, щоб наступний візит відкривався цією мовою. */
export function rememberLocale(locale: string): void {
  document.cookie = `${COOKIE}=${locale};path=/;max-age=31536000;samesite=lax`;
}

/** Повертає збережену мову лише з переліку підтримуваних. */
export function rememberedLocale(): Locale | null {
  if (typeof document === "undefined") return null;
  const value = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${COOKIE}=`))
    ?.split("=")[1];
  return routing.locales.includes(value as Locale) ? (value as Locale) : null;
}
