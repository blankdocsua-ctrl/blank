import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ChevronRight, FileText } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { DocumentIcon } from "@/components/document-icon";
import { ShareButton } from "@/components/share-button";
import { Link } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import {
  CATEGORY_META,
  categoryBySlug,
  categoryPath,
} from "@/lib/categories";
import { documentsByCategory, type Category } from "@/lib/documents";
import { sortByPopularity } from "@/lib/popularity";
import { absoluteUrl, localeAlternates, localePath, SITE_NAME, SITE_URL } from "@/lib/site";

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORY_META.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const meta = categoryBySlug(slug);
  if (!meta || !hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "CategoryPages" });
  const path = categoryPath(meta.id);
  const canonical = absoluteUrl(localePath(locale, path));
  const title = t(`items.${meta.id}.metaTitle`);
  const description = t(`items.${meta.id}.metaDescription`);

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
      siteName: SITE_NAME,
      locale: locale === "uk" ? "uk_UA" : locale === "en" ? "en_US" : "pl_PL",
      images: [{ url: `${canonical}opengraph-image.png`, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${canonical}opengraph-image.png`],
    },
    robots: { index: true, follow: true },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const meta = categoryBySlug(slug);
  if (!meta) notFound();

  setRequestLocale(locale as Locale);

  const t = await getTranslations("CategoryPages");
  const td = await getTranslations("Docs");
  const tc = await getTranslations("Categories");
  const tDoc = await getTranslations("DocumentPage");
  const category = meta.id as Category;
  const h1 = t(`items.${category}.h1`);
  const intro = t(`items.${category}.intro`);
  const faq = t.raw(`items.${category}.faq`) as { q: string; a: string }[];
  const documents = sortByPopularity(documentsByCategory(category));

  const homeUrl = absoluteUrl(localePath(locale, "/"));
  const pageUrl = absoluteUrl(localePath(locale, categoryPath(category)));

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("breadcrumbHome"), item: homeUrl },
      { "@type": "ListItem", position: 2, name: h1, item: pageUrl },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />

      <div data-category={category} className="document-route">
        <section className="relative overflow-hidden border-b border-border/60 pb-7 pt-5 sm:pb-9 sm:pt-7">
          <div className="hero-mesh pointer-events-none absolute inset-0 -z-10 opacity-70" aria-hidden="true" />
          <div className="container-page">
            <nav
              aria-label={t("breadcrumbLabel")}
              className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-ink-muted"
            >
              <Link href="/" className="transition-colors hover:text-primary">
                {t("breadcrumbHome")}
              </Link>
              <ChevronRight className="size-3" aria-hidden="true" />
              <span className="line-clamp-1 text-ink-soft" aria-current="page">
                {h1}
              </span>
            </nav>

            <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <p className="eyebrow">{t("eyebrow")}</p>
                <h1 className="mt-3 max-w-[24ch] text-[1.85rem] font-extrabold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[2.25rem] lg:text-[2.6rem]">
                  {h1}
                </h1>
                <p className="mt-3 max-w-[62ch] text-[13.5px] leading-6 text-ink-soft sm:text-[14.5px] sm:leading-7">
                  {intro}
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[color:var(--cat-border)] bg-[color:var(--cat-soft)] px-3 py-1.5 text-[12px] font-extrabold text-[color:var(--cat)]">
                  <FileText className="size-3" aria-hidden="true" />
                  {t("documentsCount", { count: documents.length })}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <ShareButton title={h1} />
              </div>
            </div>
          </div>
        </section>

        <section className="container-page py-9 sm:py-12">
          <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
            {t("documentsLabel")}
          </h2>
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {documents.map((doc) => (
              <li key={doc.slug} data-category={doc.category}>
                <Link
                  href={`/documents/${doc.slug}`}
                  className="group flex h-full items-start gap-3 rounded-xl border border-border bg-card p-4 outline-none transition-[border-color,box-shadow] duration-200 hover:border-[color:var(--cat-border)] hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border cat-border cat-bg cat-text">
                    <DocumentIcon icon={doc.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-extrabold leading-[1.3] tracking-[-0.01em] text-ink transition-colors group-hover:text-[color:var(--cat)]">
                      {td(`${doc.slug}.title`)}
                    </span>
                    <span className="mt-1 block text-[12px] leading-5 text-ink-soft">
                      <span className="font-extrabold text-ink-muted">{t("forWhatLabel")}</span>{" "}
                      {t(`items.${category}.forWhat.${doc.slug}`)}
                    </span>
                  </span>
                  <ChevronRight
                    className="mt-2 size-3.5 shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-y border-border/70 bg-surface/35 py-10 sm:py-12">
          <div className="container-page grid gap-7 lg:grid-cols-[0.38fr_0.62fr] lg:gap-14">
            <div>
              <p className="eyebrow">{t("helpEyebrow")}</p>
              <h2 className="section-title mt-2">{t("helpTitle")}</h2>
              <p className="mt-3 max-w-sm text-[13px] leading-6 text-ink-soft">{t("helpSubtitle")}</p>
            </div>
            <Accordion type="single" collapsible className="w-full">
              {faq.map((item, index) => (
                <AccordionItem key={item.q} value={`faq-${index}`}>
                  <AccordionTrigger className="text-left text-[13px] font-extrabold text-ink hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[12.5px] leading-6 text-ink-soft">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        <section className="container-page py-10 sm:py-12">
          <h2 className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">
            {t("otherTitle")}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {CATEGORY_META.filter((item) => item.id !== category).map((item) => (
              <li key={item.id} data-category={item.id}>
                <Link
                  href={categoryPath(item.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-[12px] font-extrabold text-ink-soft transition-colors hover:border-[color:var(--cat-border)] hover:text-[color:var(--cat)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span className="size-1.5 rounded-full cat-dot" aria-hidden="true" />
                  {tc(item.id)}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-9 max-w-3xl border-t border-border/70 pt-4 text-[12px] leading-5 text-ink-muted">
            {tDoc("disclaimer")}
          </p>
        </section>
      </div>
    </>
  );
}
