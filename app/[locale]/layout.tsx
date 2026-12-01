import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocaleLang } from "@/components/locale-lang";
import { ScrollRestore } from "@/components/scroll-restore";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { globalClientMessages } from "@/lib/client-messages";
import { routing, type Locale } from "@/i18n/routing";
import {
  absoluteUrl,
  localeAlternates,
  localePath,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Meta" });
  const canonical = absoluteUrl(localePath(locale, "/"));
  const image = `${canonical}opengraph-image.png`;
  const gscVerification = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: `%s — ${SITE_NAME}` },
    description: t("description"),
    applicationName: SITE_NAME,
    generator: "Next.js",
    referrer: "strict-origin-when-cross-origin",
    verification: gscVerification ? { google: gscVerification } : undefined,
    formatDetection: { email: false, address: false, telephone: false },
    alternates: {
      canonical,
      languages: localeAlternates("/"),
    },
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title: t("title"),
      description: t("description"),
      url: canonical,
      locale: locale === "uk" ? "uk_UA" : locale === "en" ? "en_US" : "pl_PL",
      images: [{ url: image, width: 1200, height: 630, alt: t("ogAlt") }],
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: [image],
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale as Locale);

  const messages = globalClientMessages(await getMessages());
  const t = await getTranslations("A11y");

  return (
    <>
      <LocaleLang locale={locale} />
      <a
        href="#content"
        className="fixed left-4 top-3 z-[100] rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-lift focus-visible:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 -translate-y-[200%] transition-transform duration-150"
      >
        {t("skip")}
      </a>
      <NextIntlClientProvider messages={messages}>
        <ScrollRestore />
        <SiteHeader />
        <main id="content" className="flex-1 pt-[68px]">
          {children}
        </main>
        <SiteFooter />
        {process.env.NEXT_PUBLIC_CF_BEACON_TOKEN ? (
          <script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CF_BEACON_TOKEN })}
          />
        ) : null}
      </NextIntlClientProvider>
    </>
  );
}
