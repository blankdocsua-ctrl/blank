import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_URL } from "@/lib/site";

export const alt = "Бланк — чернетки";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Drafts" });
  return renderOgCard({
    title: t("title"),
    kicker: t("metaDescription"),
    accent: "#0d6e63",
    site: SITE_URL,
    footer: locale === "en" ? "Free" : locale === "pl" ? "Bezpłatnie" : "Безкоштовно",
  });
}
