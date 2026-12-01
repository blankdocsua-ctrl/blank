import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { DraftsManager } from "@/components/drafts-manager";
import { pickMessages } from "@/lib/client-messages";
import { routing, type Locale } from "@/i18n/routing";
import { absoluteUrl, localeAlternates, localePath, SITE_URL } from "@/lib/site";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Drafts" });
  const path = "/drafts";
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

export default async function DraftsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale as Locale);
  const t = await getTranslations("Drafts");
  const clientMessages = pickMessages(await getMessages(), ["Drafts"]);
  const pageUrl = absoluteUrl(localePath(locale, "/drafts"));
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t("title"),
    description: t("metaDescription"),
    url: pageUrl,
    applicationCategory: "UtilityApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    inLanguage: locale === "uk" ? "uk-UA" : locale === "en" ? "en-US" : "pl-PL",
    offers: { "@type": "Offer", price: "0", priceCurrency: "UAH" },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd).replace(/</g, "\u003c") }} />
      <NextIntlClientProvider messages={clientMessages}>
        <DraftsManager />
      </NextIntlClientProvider>
    </>
  );
}
