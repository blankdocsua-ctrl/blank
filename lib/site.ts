import type { Locale } from "@/i18n/routing";

const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

if (!configuredUrl && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_SITE_URL не задано. Додайте https-домен у .env.production і виконайте npm run build:prod.",
  );
}

/** Публічна адреса сайту задається лише через змінну середовища. */
export const SITE_URL = (configuredUrl || "http://localhost:3000").replace(/\/+$/, "");

export const SITE_NAME = "Бланк";

/** Додає мовний префікс і завершальний слеш, як у статичному експорті. */
export function localePath(locale: Locale, path = "/"): string {
  const clean = path === "/" ? "" : (path.startsWith("/") ? path : `/${path}`).replace(/\/+$/, "");
  return `/${locale}${clean}/`;
}

/** Абсолютна адреса для canonical, OG і sitemap. */
export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Статичне зображення для соцмереж, згенероване окремо для кожної мови. */
export function ogImageUrl(locale: Locale): string {
  return absoluteUrl(`/og/${locale}.png`);
}

/** Набір hreflang-посилань для сторінки. */
export function localeAlternates(path = "/") {
  return {
    uk: absoluteUrl(localePath("uk", path)),
    en: absoluteUrl(localePath("en", path)),
    pl: absoluteUrl(localePath("pl", path)),
    "x-default": absoluteUrl(localePath("uk", path)),
  };
}
