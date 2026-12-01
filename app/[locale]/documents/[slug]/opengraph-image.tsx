import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { DOCUMENTS, getDocument } from "@/lib/documents";
import { categoryMeta } from "@/lib/categories";
import { OG_CONTENT_TYPE, OG_FREE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_URL } from "@/lib/site";

export const alt = "Бланк — шаблон юридичного документа";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    DOCUMENTS.map((doc) => ({ locale, slug: doc.slug })),
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const doc = getDocument(slug);
  if (!doc) return new Response("Not found", { status: 404 });

  const td = await getTranslations({ locale, namespace: "Docs" });
  const tc = await getTranslations({ locale, namespace: "Categories" });
  const tp = await getTranslations({ locale, namespace: "DocumentPage" });
  const meta = categoryMeta(doc.category);

  return renderOgCard({
    title: td(`${slug}.title`),
    kicker: tc(doc.category),
    accent: meta.color,
    site: SITE_URL,
    badge: tp("ogBadge"),
    footer: OG_FREE[locale] ?? OG_FREE.uk,
  });
}
