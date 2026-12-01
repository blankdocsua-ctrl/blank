import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { OG_CONTENT_TYPE, OG_FREE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_URL } from "@/lib/site";
import { TOOLS, getTool, TOOL_OG_COLORS } from "@/lib/tools";

export const alt = "Бланк — онлайн-інструмент";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    TOOLS.map((tool) => ({ locale, slug: tool.slug })),
  );
}

const badges: Record<string, string> = {
  uk: "Інструмент",
  en: "Tool",
  pl: "Narzędzie",
};

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const tool = getTool(slug);
  if (!tool) return new Response("Not found", { status: 404 });

  const t = await getTranslations({ locale, namespace: "Tools" });
  return renderOgCard({
    title: t(`items.${slug}.title`),
    kicker: t(`categories.${tool.category}`),
    accent: TOOL_OG_COLORS[tool.category],
    site: SITE_URL,
    badge: badges[locale] ?? badges.uk,
    footer: OG_FREE[locale] ?? OG_FREE.uk,
  });
}
