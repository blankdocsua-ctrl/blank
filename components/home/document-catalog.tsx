"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { DocumentCard, type DocumentCardData } from "@/components/document-card";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/lib/documents";
import { cn } from "@/lib/utils";

type CatalogCategory = { id: Category; label: string; href: string };

type DocumentCatalogProps = {
  documents: DocumentCardData[];
  categories: CatalogCategory[];
  labels: {
    all: string;
    found: string;
    sort: string;
    clear: string;
    create: string;
    categoryPages: string;
  };
};

export function DocumentCatalog({ documents, categories, labels }: DocumentCatalogProps) {
  const [category, setCategory] = useState<Category | "all">("all");

  const filtered = useMemo(
    () => (category === "all" ? documents : documents.filter((item) => item.doc.category === category)),
    [category, documents],
  );

  return (
    <div>
      <div className="paper-panel p-3 sm:p-3.5">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:pb-0">
          <button
            type="button"
            onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-extrabold transition-colors",
              category === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-ink-soft hover:border-[color:var(--input)] hover:text-ink",
            )}
          >
            {labels.all}
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              data-category={item.id}
              onClick={() => setCategory(item.id)}
              aria-pressed={category === item.id}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-extrabold transition-colors",
                category === item.id
                  ? "border-[color:var(--cat)] bg-[color:var(--cat)] text-[color:var(--primary-foreground)]"
                  : "border-border bg-card text-ink-soft hover:border-[color:var(--cat-border)] hover:text-ink",
              )}
            >
              <span
                className={cn("size-1.5 rounded-full", category === item.id ? "bg-[color:var(--primary-foreground)]/80" : "cat-dot")}
                aria-hidden="true"
              />
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-border/70 px-1 pt-2.5 text-[12px]">
          <span className="font-extrabold uppercase tracking-[0.08em] text-ink-muted">
            {labels.categoryPages}:
          </span>
          {categories.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              data-category={item.id}
              className="font-bold text-ink-soft underline decoration-border underline-offset-2 transition-colors hover:text-[color:var(--cat)] hover:decoration-[color:var(--cat-border)]"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <p className="flex flex-wrap items-center gap-2 text-[12px] font-bold uppercase tracking-[0.11em] text-ink-muted" aria-live="polite">
          <span>{labels.found.replace("{count}", String(filtered.length))}</span>
          <span aria-hidden="true" className="text-ink-muted">·</span>
          <span>{labels.sort}</span>
        </p>
        {category !== "all" && (
          <button
            type="button"
            onClick={() => setCategory("all")}
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-primary hover:text-accent"
          >
            <X className="size-3.5" aria-hidden="true" />
            {labels.clear}
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => (
          <DocumentCard key={item.doc.slug} data={item} createLabel={labels.create} />
        ))}
      </div>
    </div>
  );
}
