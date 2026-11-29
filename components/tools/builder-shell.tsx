"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { ChevronRight, Eye, HelpCircle, PenLine, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ShareButton } from "@/components/share-button";
import { ToolCard } from "@/components/tools/tool-card";
import { ToolIcon } from "@/components/tools/tool-icon";
import { Link } from "@/i18n/navigation";
import { relatedTools, TOOL_ACCENTS, type ToolDefinition } from "@/lib/tools";
import { cn } from "@/lib/utils";

type HelpItem = { q: string; a: string };

export function BuilderShell({
  tool,
  tabs,
  controls,
  result,
  footerNote,
}: {
  tool: ToolDefinition;
  tabs: ReactNode;
  controls: ReactNode;
  result: ReactNode;
  footerNote?: ReactNode;
}) {
  const t = useTranslations("Tools");
  const accent = TOOL_ACCENTS[tool.category];
  const help = t.raw(`items.${tool.slug}.help`) as HelpItem[];
  const related = relatedTools(tool.slug);
  const title = t(`items.${tool.slug}.title`);
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const style = {
    "--tool-accent": accent.color,
    "--tool-soft": accent.soft,
    "--tool-border": accent.border,
  } as CSSProperties;

  return (
    <div className="container-page py-7 sm:py-9 lg:py-10" style={style}>
      <nav aria-label={t("breadcrumbs")} className="flex flex-wrap items-center gap-1.5 text-caption font-bold text-ink-muted">
        <Link href="/" className="transition-colors hover:text-ink">{t("home")}</Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href="/tools" className="transition-colors hover:text-ink">{t("title")}</Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span aria-current="page" className="text-ink">{title}</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-md" style={{ backgroundColor: accent.soft, color: accent.color }}>
            <ToolIcon name={tool.icon} className="size-[18px]" />
          </span>
          <span className="rounded-full border px-2.5 py-1 text-micro font-extrabold uppercase tracking-[0.12em]" style={{ borderColor: accent.border, backgroundColor: accent.soft, color: accent.color }}>
            {t(`categories.${tool.category}`)}
          </span>
        </div>
        <h1 className="mt-3 text-h1 font-extrabold leading-[1.1] tracking-[-0.03em] text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-caption leading-normal text-ink-soft sm:text-sm">{t(`items.${tool.slug}.short`)}</p>
      </header>

      <div className="mt-5">{tabs}</div>

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-card p-1.5 lg:hidden" role="tablist" aria-label={t("common.controls")}>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === "editor"}
          onClick={() => setMobileView("editor")}
          className={cn("inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md text-caption font-extrabold transition-colors", mobileView === "editor" ? "bg-ink text-card" : "text-ink-soft hover:bg-secondary")}
        >
          <PenLine className="size-3.5" aria-hidden="true" />
          {t("common.editor")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === "preview"}
          onClick={() => setMobileView("preview")}
          className={cn("inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md text-caption font-extrabold transition-colors", mobileView === "preview" ? "bg-ink text-card" : "text-ink-soft hover:bg-secondary")}
        >
          <Eye className="size-3.5" aria-hidden="true" />
          {t("common.preview")}
        </button>
      </div>

      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(300px,390px)_minmax(0,1fr)] lg:gap-6">
        <aside className={cn("lg:sticky lg:top-[88px]", mobileView === "preview" && "hidden lg:block")}>
          <div className="rounded-lg border border-border bg-card shadow-soft lg:max-h-[calc(100svh-108px)] lg:overflow-y-auto lg:overscroll-contain">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <SlidersHorizontal className="size-3.5 text-[color:var(--tool-accent)]" aria-hidden="true" />
              <h2 className="text-caption font-extrabold uppercase tracking-[0.12em] text-ink">{t("common.controls")}</h2>
            </div>
            <div className="space-y-4 p-4">{controls}</div>
          </div>
        </aside>
        <section aria-live="polite" className={cn("min-w-0 overflow-x-auto", mobileView === "editor" && "hidden lg:block")}>
          {result}
          {footerNote}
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
              <AccordionTrigger className="text-body font-bold">{item.q}</AccordionTrigger>
              <AccordionContent className="max-w-[70ch] text-body text-ink-soft">{item.a}</AccordionContent>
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
          <span className="text-micro font-bold text-ink-muted">{t("common.local")}</span>
        </div>
        <p className="max-w-xl text-micro leading-hint text-ink-muted">{t("common.disclaimer")}</p>
      </div>
    </div>
  );
}
