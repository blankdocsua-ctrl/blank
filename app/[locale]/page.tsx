import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Calculator, FileText, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroPreview } from "@/components/home/hero-preview";
import { DocumentCatalog } from "@/components/home/document-catalog";
import { ToolIcon } from "@/components/tools/tool-icon";
import { Link } from "@/i18n/navigation";
import { pickMessages } from "@/lib/client-messages";
import { routing, type Locale } from "@/i18n/routing";
import { DOCUMENTS } from "@/lib/documents";
import { sortByPopularity } from "@/lib/popularity";
import { SITUATIONS } from "@/lib/situations";
import { getTool, INDEX_TOOLS, TOOL_ACCENTS, toolCardKey } from "@/lib/tools";
import {
  absoluteUrl,
  localeAlternates,
  localePath,
  ogImageUrl,
  SITE_URL,
} from "@/lib/site";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Meta" });
  const canonical = absoluteUrl(localePath(locale, "/"));
  const image = ogImageUrl(locale);
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: t("title") },
    description: t("description"),
    alternates: { canonical, languages: localeAlternates("/") },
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

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale as Locale);

  const t = await getTranslations("Home");
  const td = await getTranslations("Docs");
  const tc = await getTranslations("Categories");
  const tt = await getTranslations("Tools");
  const clientMessages = pickMessages(await getMessages(), ["Home"]);

  const featuredTools = ["days-between", "qr-code", "iban-check", "resume"]
    .map((slug) => getTool(slug))
    .flatMap((tool) => (tool ? [tool] : []));

  const documents = sortByPopularity(DOCUMENTS).map((doc) => ({
    doc,
    title: td(`${doc.slug}.title`),
    short: td(`${doc.slug}.short`),
    scenario: td(`${doc.slug}.scenario`),
    categoryLabel: tc(doc.category),
  }));

  const categories = [
    { id: "work" as const, label: tc("work") },
    { id: "finance" as const, label: tc("finance") },
    { id: "housing" as const, label: tc("housing") },
    { id: "consumer" as const, label: tc("consumer") },
    { id: "personal" as const, label: tc("personal") },
    { id: "household" as const, label: tc("household") },
    { id: "appeals" as const, label: tc("appeals") },
  ];

  const situations = SITUATIONS.map((item) => ({
    href: item.href,
    text: t(`situations.items.${item.key}`),
  }));

  return (
    <>
      {/* ── Герой ─────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="hero-mesh pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="container-page grid items-center gap-10 pb-14 pt-10 sm:gap-12 sm:pb-16 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pb-20 lg:pt-16">
          <div className="max-w-[640px] motion-safe:animate-rise-in">
            <p className="eyebrow">
              <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
              {t("eyebrow")}
            </p>
            <h1 className="display-title mt-4 text-balance">
              {t("title")}
            </h1>
            <p className="lede mt-5 max-w-[54ch]">{t("subtitle")}</p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="group h-12 gap-2 px-5 text-[14px]">
                <a href="#documents">
                  {t("primaryCta")}
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="group h-12 gap-2 px-5 text-[14px]">
                <Link href="/tools">
                  {t("secondaryCta")}
                  <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            <p className="mt-6 inline-flex items-center gap-2 text-[11.5px] font-bold tracking-[0.01em] text-ink-muted">
              <span className="size-1.5 rounded-full bg-[color:var(--finance)]" aria-hidden="true" />
              {t("trustLine")}
            </p>
          </div>

          <div className="motion-safe:animate-rise-in motion-safe:[animation-delay:120ms]">
            <NextIntlClientProvider messages={clientMessages}>
              <HeroPreview />
            </NextIntlClientProvider>
          </div>
        </div>
      </section>

      {/* ── Два входи + ситуації ──────────────────────────────────────── */}
      <section id="start" className="scroll-mt-24 py-12 sm:py-14" aria-labelledby="paths-title">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">{t("paths.eyebrow")}</p>
              <h2 id="paths-title" className="section-title mt-2">{t("paths.title")}</h2>
            </div>
            <p className="max-w-md text-[13px] leading-6 text-ink-soft">{t("paths.subtitle")}</p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Link
              href="/#documents"
              className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-5 pb-6 shadow-soft transition-[border-color,box-shadow] duration-200 ease-out hover:border-[color:var(--finance-border)] hover:shadow-lift sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-12 place-items-center rounded-xl bg-[color:var(--finance-soft)] text-[color:var(--finance)]">
                  <FileText className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[12px] font-bold tracking-[0.06em] text-ink-muted" aria-hidden="true">
                  {DOCUMENTS.length.toString().padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-5 text-[22px] font-extrabold tracking-[-0.03em] text-ink">{t("paths.documentsTitle")}</h3>
              <p className="mt-2 max-w-[46ch] text-[13px] leading-6 text-ink-soft">{t("paths.documentsText")}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                <span className="text-[10.5px] font-bold text-ink-muted">{t("paths.documentsMeta")}</span>
                <span className="inline-flex items-center gap-1 text-[12px] font-extrabold text-[color:var(--finance)]">
                  {t("paths.documentsCta")}
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </Link>

            <Link
              href="/tools"
              className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card p-5 pb-6 shadow-soft transition-[border-color,box-shadow] duration-200 ease-out hover:border-[color:var(--work-border)] hover:shadow-lift sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-12 place-items-center rounded-xl bg-[color:var(--work-soft)] text-[color:var(--work)]">
                  <Calculator className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[12px] font-bold tracking-[0.06em] text-ink-muted" aria-hidden="true">
                  {INDEX_TOOLS.length.toString().padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-5 text-[22px] font-extrabold tracking-[-0.03em] text-ink">{t("paths.toolsTitle")}</h3>
              <p className="mt-2 max-w-[46ch] text-[13px] leading-6 text-ink-soft">{t("paths.toolsText")}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                <span className="text-[10.5px] font-bold text-ink-muted">{t("paths.toolsMeta")}</span>
                <span className="inline-flex items-center gap-1 text-[12px] font-extrabold text-[color:var(--work)]">
                  {t("paths.toolsCta")}
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </div>

          <div className="mt-4 rounded-xl border border-border/80 bg-surface/50 p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
              <h3 id="situations-title" className="text-[13.5px] font-extrabold text-ink">{t("situations.title")}</h3>
              <p className="text-[10.5px] font-bold text-ink-muted">{t("situations.hint")}</p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {situations.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex min-h-[54px] items-start justify-between gap-3 rounded-lg border border-border bg-card p-2.5 text-[12px] font-bold leading-[1.45] text-ink transition-colors hover:border-[color:var(--finance-border)] hover:bg-[color:var(--finance-soft)]/50"
                >
                  <span>{item.text}</span>
                  <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-ink-muted transition-colors group-hover:text-[color:var(--finance)]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Інструменти ───────────────────────────────────────────────── */}
      <section id="home-tools" className="scroll-mt-24 border-y border-border/60 bg-surface/40 py-12 sm:py-14" aria-labelledby="home-tools-title">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">{t("tools.eyebrow")}</p>
              <h2 id="home-tools-title" className="section-title mt-2">{t("tools.title")}</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink-soft">{t("tools.subtitle")}</p>
            </div>
            <Button asChild variant="outline" size="sm" className="h-10 shrink-0 gap-1.5 self-start px-3.5 text-[12px] sm:self-auto">
              <Link href="/tools">
                {t("tools.all")}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTools.map((tool) => {
              const accent = TOOL_ACCENTS[tool.category];
              const cardKey = toolCardKey(tool.slug);
              return (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className="group flex flex-col rounded-xl border border-border bg-card p-4 shadow-soft transition-[border-color,box-shadow] duration-200 ease-out hover:border-[color:var(--tool-border)] hover:shadow-lift"
                  style={{ "--tool-border": accent.border } as CSSProperties}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-lg" style={{ backgroundColor: accent.soft, color: accent.color }}>
                      <ToolIcon name={tool.icon} className="size-[18px]" />
                    </span>
                    <ArrowUpRight className="size-4 text-ink-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-[9.5px] font-extrabold uppercase tracking-[0.14em]" style={{ color: accent.color }}>
                    {tt(`categories.${tool.category}`)}
                  </p>
                  <h3 className="mt-1 text-[14.5px] font-extrabold leading-5 text-ink">{tt(`items.${cardKey}.title`)}</h3>
                  <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[1.5] text-ink-muted">{tt(`items.${cardKey}.short`)}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Каталог ───────────────────────────────────────────────────── */}
      <section id="documents" className="scroll-mt-24 pb-14 pt-12 sm:pb-16 sm:pt-14">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">{t("catalog.eyebrow")}</p>
              <h2 className="section-title mt-2">{t("catalog.title")}</h2>
              <p className="mt-2 max-w-xl text-[13px] leading-6 text-ink-soft">{t("catalog.subtitle")}</p>
            </div>
            <p className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[color:var(--finance-border)] bg-[color:var(--finance-soft)] px-3 py-1.5 text-[10.5px] font-extrabold text-[color:var(--finance)] sm:self-auto">
              <span className="size-1.5 rounded-full bg-[color:var(--finance)]" aria-hidden="true" />
              {t("catalog.freeBadge")}
            </p>
          </div>

          <div className="mt-6">
            <DocumentCatalog
              documents={documents}
              categories={categories}
              labels={{
                all: t("catalog.all"),
                found: t("catalog.found", { count: "{count}" }),
                sort: t("catalog.sort"),
                clear: t("catalog.clear"),
                create: t("catalog.create"),
              }}
            />
          </div>

          <p className="mt-10 max-w-3xl border-t border-border/70 pt-4 text-[10.5px] leading-5 text-ink-muted">
            {t("disclaimer")}
          </p>
        </div>
      </section>
    </>
  );
}
