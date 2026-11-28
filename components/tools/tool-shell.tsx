"use client";

import type { CSSProperties, ReactNode } from "react";
import { ChevronRight, HelpCircle, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ShareButton } from "@/components/share-button";
import { ToolCard } from "@/components/tools/tool-card";
import { ToolIcon } from "@/components/tools/tool-icon";
import { Link } from "@/i18n/navigation";
import { relatedTools, TOOL_ACCENTS, type ToolDefinition } from "@/lib/tools";

type HelpItem = { q: string; a: string };

export function ToolShell({
  tool,
  controls,
  result,
  switcher,
}: {
  tool: ToolDefinition;
  controls: ReactNode;
  result: ReactNode;
  switcher?: ReactNode;
}) {
  const t = useTranslations("Tools");
  const accent = TOOL_ACCENTS[tool.category];
  const help = t.raw(`items.${tool.slug}.help`) as HelpItem[];
  const related = relatedTools(tool.slug);
  const title = t(`items.${tool.slug}.title`);
  const style = {
    "--tool-accent": accent.color,
    "--tool-soft": accent.soft,
    "--tool-border": accent.border,
  } as CSSProperties;

  return (
    <div className="container-page py-6 sm:py-8 lg:py-9" style={style}>
      <nav aria-label={t("breadcrumbs")} className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-ink-muted">
        <Link href="/" className="transition-colors hover:text-ink">{t("home")}</Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href="/tools" className="transition-colors hover:text-ink">{t("title")}</Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span aria-current="page" className="text-ink">{title}</span>
      </nav>

      <header className="mt-5 max-w-3xl">
        <div className="flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-lg" style={{ backgroundColor: accent.soft, color: accent.color }}>
            <ToolIcon name={tool.icon} className="size-[19px]" />
          </span>
          <span className="rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em]" style={{ borderColor: accent.border, backgroundColor: accent.soft, color: accent.color }}>
            {t(`categories.${tool.category}`)}
          </span>
        </div>
        <h1 className="mt-3 text-[1.75rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[2.1rem]">{title}</h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-6 text-ink-soft sm:text-[14.5px]">{t(`items.${tool.slug}.short`)}</p>
      </header>

      {switcher ? (
        <div className="sticky top-[68px] z-30 mt-5 border-y border-border/70 bg-background py-2 sm:rounded-lg sm:border sm:px-2">
          {switcher}
        </div>
      ) : null}

      <div className={switcher ? "mt-5 grid items-start gap-5 lg:grid-cols-[minmax(280px,356px)_minmax(0,1fr)] lg:gap-6" : "mt-6 grid items-start gap-5 lg:grid-cols-[minmax(280px,356px)_minmax(0,1fr)] lg:gap-6"}>
        <aside className={switcher ? "lg:sticky lg:top-[144px]" : "lg:sticky lg:top-[84px]"}>
          <div className="rounded-xl border border-border bg-card shadow-soft lg:max-h-[calc(100svh-104px)] lg:overflow-y-auto lg:overscroll-contain">
            <div className="flex items-center gap-2 border-b border-border bg-surface/60 px-4 py-3">
              <SlidersHorizontal className="size-3.5 text-[color:var(--tool-accent)]" aria-hidden="true" />
              <h2 className="text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-ink">{t("common.controls")}</h2>
            </div>
            <div className="space-y-4 p-4">{controls}</div>
          </div>
        </aside>
        <section aria-live="polite" className="min-w-0">
          {result}
        </section>
      </div>

      <section className="mt-10 border-t border-border pt-7">
        <div className="flex items-center gap-2">
          <HelpCircle className="size-4 text-ink-muted" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-ink">{t("common.help")}</h2>
        </div>
        <Accordion type="single" collapsible className="mt-2">
          {help.map((item, index) => (
            <AccordionItem key={item.q} value={`help-${index}`}>
              <AccordionTrigger className="text-[13px]">{item.q}</AccordionTrigger>
              <AccordionContent className="max-w-3xl text-[12px] leading-5 text-ink-soft">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-extrabold text-ink">{t("common.related")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((item) => <ToolCard key={item.slug} tool={item} />)}
        </div>
      </section>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <ShareButton title={title} />
          <span className="text-[10px] font-bold text-ink-muted">{t("common.local")}</span>
        </div>
        <p className="max-w-xl text-[10px] leading-4 text-ink-muted">{t("common.disclaimer")}</p>
      </div>
    </div>
  );
}
