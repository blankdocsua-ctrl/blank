import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ToolPageContent } from "@/components/tools/tool-content";
import { toolPageMessages } from "@/lib/client-messages";
import { routing, type Locale } from "@/i18n/routing";
import { TOOLS, getTool } from "@/lib/tools";
import { absoluteUrl, localeAlternates, localePath, SITE_URL } from "@/lib/site";

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!getTool(slug) || !hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Tools" });
  const path = `/tools/${slug}`;
  const canonical = absoluteUrl(localePath(locale, path));
  const title = t(`items.${slug}.metaTitle`);
  const description = t(`items.${slug}.metaDescription`);
  const image = `${canonical}opengraph-image.png`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: { canonical, languages: localeAlternates(path) },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      siteName: "Бланк",
      locale: locale === "uk" ? "uk_UA" : locale === "en" ? "en_US" : "pl_PL",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: { index: true, follow: true },
  };
}

export default async function ToolPage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const tool = getTool(slug);
  if (!tool) notFound();
  setRequestLocale(locale as Locale);

  const t = await getTranslations("Tools");
  const clientMessages = toolPageMessages(await getMessages(), slug);
  const title = t(`items.${slug}.title`);
  const description = t(`items.${slug}.short`);
  const help = t.raw(`items.${slug}.help`) as { q: string; a: string }[];
  const pageUrl = absoluteUrl(localePath(locale, `/tools/${slug}`));
  const toolsUrl = absoluteUrl(localePath(locale, "/tools"));
  const homeUrl = absoluteUrl(localePath(locale, "/"));
  const language = locale === "uk" ? "uk-UA" : locale === "en" ? "en-US" : "pl-PL";

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: title,
    description,
    url: pageUrl,
    applicationCategory: "UtilityApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    inLanguage: language,
    offers: { "@type": "Offer", price: "0", priceCurrency: "UAH" },
    publisher: { "@type": "Organization", name: "Бланк", url: absoluteUrl(localePath(locale, "/")) },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: help.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("home"), item: homeUrl },
      { "@type": "ListItem", position: 2, name: t("title"), item: toolsUrl },
      { "@type": "ListItem", position: 3, name: title, item: pageUrl },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }} />
      <NextIntlClientProvider messages={clientMessages}>
        <ToolPageContent slug={slug} />
      </NextIntlClientProvider>
    </>
  );
}
