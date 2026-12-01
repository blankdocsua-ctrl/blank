import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_URL } from "@/lib/site";

export const alt = "Бланк — юридичні документи та інструменти";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Home" });
  return renderOgCard({
    title: t("title"),
    kicker: t("eyebrow"),
    accent: "#1a49c9",
    site: SITE_URL,
  });
}
