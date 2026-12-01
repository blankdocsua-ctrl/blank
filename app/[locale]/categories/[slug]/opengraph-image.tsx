import { getTranslations } from "next-intl/server";
import { CATEGORY_META, categoryBySlug, categoryMeta } from "@/lib/categories";
import { routing } from "@/i18n/routing";
import { OG_CONTENT_TYPE, OG_FREE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_URL } from "@/lib/site";

export const alt = "Бланк — категорія документів";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    CATEGORY_META.map((item) => ({ locale, slug: item.slug })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const meta = categoryBySlug(slug);
  if (!meta) return new Response("Not found", { status: 404 });

  const t = await getTranslations({ locale, namespace: "CategoryPages" });
  const tc = await getTranslations({ locale, namespace: "Categories" });

  return renderOgCard({
    title: t(`items.${meta.id}.h1`),
    kicker: tc(meta.id),
    accent: categoryMeta(meta.id).color,
    site: SITE_URL,
    badge: t("ogBadge"),
    footer: OG_FREE[locale] ?? OG_FREE.uk,
  });
}
