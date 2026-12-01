import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_URL } from "@/lib/site";

export const alt = "Бланк — інструменти";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const badges: Record<string, string> = {
  uk: "8 інструментів",
  en: "8 tools",
  pl: "8 narzędzi",
};

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Tools" });
  return renderOgCard({
    title: t("title"),
    kicker: t("eyebrow"),
    accent: "#8a5210",
    site: SITE_URL,
    badge: badges[locale] ?? badges.uk,
    footer: locale === "en" ? "Free" : locale === "pl" ? "Bezpłatnie" : "Безкоштовно",
  });
}
