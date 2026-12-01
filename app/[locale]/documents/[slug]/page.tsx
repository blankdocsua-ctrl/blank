import type { Metadata } from "next";
import "./document-font.css";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  Check,
  ChevronRight,
  FileCheck2,
  FileText,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { DocumentCard } from "@/components/document-card";
import { DocumentWorkspaceLoader } from "@/components/document-workspace-loader";
import { ExampleDocument } from "@/components/example-document";
import { CategoryPill } from "@/components/category-pill";
import { ShareButton } from "@/components/share-button";
import { Link } from "@/i18n/navigation";
import { documentPageMessages } from "@/lib/client-messages";
import { routing, type Locale } from "@/i18n/routing";
import { categoryPath } from "@/lib/categories";
import { DOCUMENTS, documentsByCategory, getDocument } from "@/lib/documents";
import { sortByPopularity } from "@/lib/popularity";
import {
  absoluteUrl,
  localeAlternates,
  localePath,
  SITE_URL,
} from "@/lib/site";

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return DOCUMENTS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const doc = getDocument(slug);
  if (!doc || !hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "Docs" });
  const path = `/documents/${slug}`;
  const canonical = absoluteUrl(localePath(locale, path));
  const title = t(`${slug}.metaTitle`);
  const description = t(`${slug}.metaDescription`);
  const image = `${canonical}opengraph-image.png`;

  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: { canonical, languages: localeAlternates(path) },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      siteName: "Бланк",
      locale: locale === "uk" ? "uk_UA" : locale === "en" ? "en_US" : "pl_PL",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

export default async function DocumentPage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const doc = getDocument(slug);
  if (!doc) notFound();

  setRequestLocale(locale as Locale);

  const t = await getTranslations("DocumentPage");
  const clientMessages = documentPageMessages(await getMessages(), slug);
  const td = await getTranslations("Docs");
  const tc = await getTranslations("Categories");
  const tn = await getTranslations("Common");
  const tt = await getTranslations("TemplateNotice");
  const tcat = await getTranslations("Home.catalog");

  const title = td(`${slug}.title`);
  const intro = td(`${slug}.intro`);
  const scenario = td(`${slug}.scenario`);
  const help = td.raw(`${slug}.help`) as { q: string; a: string }[];
  const mistakes = (td.raw(`${slug}.mistakes`) ?? []) as string[];
  const nextSteps = (td.raw(`${slug}.nextSteps`) ?? []) as string[];

  const pageUrl = absoluteUrl(localePath(locale, `/documents/${slug}`));
  const homeUrl = absoluteUrl(localePath(locale, "/"));
  const categoryUrl = absoluteUrl(localePath(locale, categoryPath(doc.category)));
  const categoryLabel = tc(doc.category);
  const tw = await getTranslations({ locale, namespace: "Workspace" });

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("breadcrumbHome"), item: homeUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: t("breadcrumbDocuments"),
        item: `${homeUrl}#documents`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: categoryLabel,
        item: categoryUrl,
      },
      { "@type": "ListItem", position: 4, name: title, item: pageUrl },
    ],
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

  const howToJsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: tw("nextStepsTitle"),
    description: intro,
    url: pageUrl,
    inLanguage: locale === "uk" ? "uk-UA" : locale === "en" ? "en-US" : "pl-PL",
    step: nextSteps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step,
      text: step,
      url: `${pageUrl}#next-steps`,
    })),
  };

  const sameCategory = sortByPopularity(
    documentsByCategory(doc.category).filter((item) => item.slug !== doc.slug),
  );
  const similar = [...sameCategory, ...sortByPopularity(DOCUMENTS.filter((item) => item.category !== doc.category))]
    .slice(0, 3)
    .map((item) => ({
      doc: { slug: item.slug, category: item.category, icon: item.icon },
      title: td(`${item.slug}.title`),
      short: td(`${item.slug}.short`),
      scenario: td(`${item.slug}.scenario`),
      categoryLabel: tc(item.category),
    }));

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
      {nextSteps.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd).replace(/</g, "\\u003c") }}
        />
      )}

      <div data-category={doc.category} className="document-route">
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
              <Link href="/#documents" className="transition-colors hover:text-primary">
                {t("breadcrumbDocuments")}
              </Link>
              <ChevronRight className="size-3" aria-hidden="true" />
              <Link
                href={categoryPath(doc.category)}
                className="transition-colors hover:text-primary"
              >
                {categoryLabel}
              </Link>
              <ChevronRight className="size-3" aria-hidden="true" />
              <span className="line-clamp-1 text-ink-soft" aria-current="page">
                {title}
              </span>
            </nav>

            <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryPill category={doc.category} label={tc(doc.category)} />
                  <Badge variant="soft" className="gap-1">
                    <FileCheck2 className="size-3" aria-hidden="true" />
                    {t("introBadge")}
                  </Badge>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[color:var(--personal-border)] bg-[color:var(--personal-soft)] px-2.5 py-1 text-[12px] font-extrabold uppercase tracking-[0.06em] text-[color:var(--personal)]">
                    <ShieldCheck className="size-2.5" aria-hidden="true" />
                    {tn("local")}
                  </span>
                </div>
                <h1 className="mt-4 max-w-[26ch] text-[1.85rem] font-extrabold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[2.25rem] lg:text-[2.6rem]">
                  {title}
                </h1>
                <p className="mt-3 max-w-[62ch] text-[13.5px] leading-6 text-ink-soft sm:text-[14.5px] sm:leading-7">
                  {intro}
                </p>
                <p className="mt-2 max-w-[62ch] text-[12px] leading-5 text-ink-muted">
                  <span className="font-extrabold text-ink-soft">{t("scenarioLabel")}</span> {scenario}
                </p>
                <p className="mt-1.5 max-w-[62ch] text-[12px] leading-5 text-ink-muted">
                  {t("blankHint")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <ShareButton title={title} />
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/85 px-3 py-2 text-[12px] font-bold text-ink-muted">
                  <FileText className="size-3.5" aria-hidden="true" />
                  {t("formatsBadge")}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page py-7 sm:py-9">
          <NextIntlClientProvider messages={clientMessages}>
            <DocumentWorkspaceLoader doc={doc} title={title} />
          </NextIntlClientProvider>

          <div className="mt-5 flex flex-col gap-2 rounded-lg border border-border bg-surface/60 px-4 py-3 text-[12px] leading-5 text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-start gap-2">
              <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-[color:var(--personal)]" aria-hidden="true" />
              <span>
                <strong className="font-extrabold text-ink-soft">{tt("title")}.</strong> {tt("text")}
              </span>
            </p>
            <span className="inline-flex shrink-0 items-center gap-1 font-bold">
              <Check className="size-3" strokeWidth={3} aria-hidden="true" />
              {tn("local")}
            </span>
          </div>
        </section>

        <ExampleDocument doc={doc} />

        <section className="border-y border-border/70 bg-surface/35 py-12 sm:py-14">
          <div className="container-page grid gap-8 lg:grid-cols-[0.38fr_0.62fr] lg:gap-14">
            <div>
              <p className="eyebrow">{t("helpEyebrow")}</p>
              <h2 className="section-title mt-2">{t("helpTitle")}</h2>
              <p className="mt-3 max-w-sm text-[13px] leading-6 text-ink-soft">{t("helpSubtitle")}</p>
            </div>
            <Accordion type="single" collapsible className="w-full">
              {help.map((item, index) => (
                <AccordionItem key={item.q} value={`help-${index}`}>
                  <AccordionTrigger className="text-left text-[13px] font-extrabold text-ink hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[12.5px] leading-6 text-ink-soft">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
              {mistakes.length > 0 && (
                <AccordionItem value="mistakes">
                  <AccordionTrigger className="text-left text-[13px] font-extrabold text-ink hover:no-underline">
                    {t("mistakesTitle")}
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="mb-2 text-[12px] leading-5 text-ink-soft">{t("mistakesSubtitle")}</p>
                    <ul className="space-y-2">
                      {mistakes.map((mistake) => (
                        <li key={mistake} className="flex items-start gap-2 text-[12px] leading-5 text-ink-soft">
                          <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[color:var(--warning)]" aria-hidden="true" />
                          <span>{mistake}</span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )}
            </Accordion>
          </div>
        </section>

        <section className="container-page py-12 sm:py-14">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
                {t("relatedTitle")}
              </h2>
              <p className="mt-1 text-[12px] text-ink-muted">{t("relatedText")}</p>
            </div>
            <Link href="/#documents" className="btn-link-arrow">
              {tn("allDocuments")}
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {similar.map((item) => (
              <DocumentCard key={item.doc.slug} data={item} createLabel={tcat("create")} />
            ))}
          </div>

          <p className="mt-10 max-w-3xl border-t border-border/70 pt-4 text-[12px] leading-5 text-ink-muted">
            {t("disclaimer")}
          </p>
        </section>
      </div>
    </>
  );
}
