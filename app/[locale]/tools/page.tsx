import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ToolCatalog } from "@/components/tools/tool-catalog";
import { toolIndexMessages } from "@/lib/client-messages";
import { routing, type Locale } from "@/i18n/routing";
import { INDEX_TOOLS } from "@/lib/tools";
import { absoluteUrl, localeAlternates, localePath, SITE_URL } from "@/lib/site";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Tools" });
  const path = "/tools";
  const canonical = absoluteUrl(localePath(locale, path));
  const image = `${canonical}opengraph-image.png`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: t("metaTitle") },
    description: t("metaDescription"),
    alternates: { canonical, languages: localeAlternates(path) },
    openGraph: {
      type: "website",
      title: t("metaTitle"),
      description: t("metaDescription"),
      url: canonical,
      siteName: "Бланк",
      locale: locale === "uk" ? "uk_UA" : locale === "en" ? "en_US" : "pl_PL",
      images: [{ url: image, width: 1200, height: 630, alt: t("title") }],
    },
    twitter: { card: "summary_large_image", title: t("metaTitle"), description: t("metaDescription"), images: [image] },
    robots: { index: true, follow: true },
  };
}

export default async function ToolsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale as Locale);
  const t = await getTranslations("Tools");
  const clientMessages = toolIndexMessages(await getMessages());
  const pageUrl = absoluteUrl(localePath(locale, "/tools"));
  const homeUrl = absoluteUrl(localePath(locale, "/"));

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("home"), item: homeUrl },
      { "@type": "ListItem", position: 2, name: t("title"), item: pageUrl },
    ],
  };

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: t("title"),
    description: t("subtitle"),
    url: pageUrl,
    inLanguage: locale === "uk" ? "uk-UA" : locale === "en" ? "en-US" : "pl-PL",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: INDEX_TOOLS.map((tool, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: t(`items.${tool.slug === "days-between" ? "date-calculator" : tool.slug}.title`),
        url: absoluteUrl(localePath(locale, `/tools/${tool.slug}`)),
      })),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }} />
      <NextIntlClientProvider messages={clientMessages}>
        <ToolCatalog />
      </NextIntlClientProvider>
    </>
  );
}
