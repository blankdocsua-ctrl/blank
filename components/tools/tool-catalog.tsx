"use client";

import { useState } from "react";
import { ChevronRight, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolCard } from "@/components/tools/tool-card";
import { Link } from "@/i18n/navigation";
import { INDEX_TOOLS, TOOL_CATEGORIES, type ToolCategory } from "@/lib/tools";
import { cn } from "@/lib/utils";

type Filter = "all" | ToolCategory;

export function ToolCatalog() {
  const t = useTranslations("Tools");
  const [filter, setFilter] = useState<Filter>("all");
  const tools = filter === "all" ? INDEX_TOOLS : INDEX_TOOLS.filter((tool) => tool.category === filter);

  return (
    <div className="container-page py-8 sm:py-10 lg:py-12">
      <nav aria-label={t("breadcrumbs")} className="flex items-center gap-1.5 text-[11px] font-bold text-ink-muted">
        <Link href="/" className="transition-colors hover:text-ink">{t("home")}</Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span aria-current="page" className="text-ink">{t("title")}</span>
      </nav>

      <header className="mt-6 max-w-3xl">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-5xl">{t("title")}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft sm:text-base sm:leading-7">{t("subtitle")}</p>
      </header>

      <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label={t("catalog.filterLabel")}>
        {(["all", ...TOOL_CATEGORIES] as Filter[]).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
              filter === value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-ink-soft hover:border-[color:var(--input)] hover:text-ink",
            )}
          >
            {t(`categories.${value}`)}
          </button>
        ))}
      </div>

      <p className="mt-4 text-[11px] font-bold text-ink-muted">{t("catalog.found", { count: tools.length })}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tools.map((tool) => <ToolCard key={tool.slug} tool={tool} />)}
      </div>

      <aside className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card px-5 py-4 shadow-soft">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
          <div>
            <p className="text-[13px] font-extrabold text-ink">{t("catalog.documentsTitle")}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-ink-muted">{t("catalog.documentsText")}</p>
          </div>
        </div>
        <Link href="/#documents" className="btn-link-arrow text-[12px]">{t("catalog.documentsCta")}</Link>
      </aside>
    </div>
  );
}
