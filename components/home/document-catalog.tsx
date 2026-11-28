"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { DocumentCard, type DocumentCardData } from "@/components/document-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/lib/documents";
import { cn } from "@/lib/utils";

type CatalogCategory = { id: Category; label: string };

type DocumentCatalogProps = {
  documents: DocumentCardData[];
  categories: CatalogCategory[];
  labels: {
    searchLabel: string;
    searchPlaceholder: string;
    all: string;
    found: string;
    emptyTitle: string;
    emptyText: string;
    clear: string;
    create: string;
  };
};

export function DocumentCatalog({ documents, categories, labels }: DocumentCatalogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("uk-UA");
    const tokens = normalized.split(/\s+/).filter((token) => token.length > 1);
    return documents.filter((item) => {
      if (category !== "all" && item.doc.category !== category) return false;
      if (!normalized) return true;
      const haystack = [
        item.title,
        item.short,
        item.categoryLabel,
        item.doc.slug.replace(/-/g, " "),
      ]
        .join(" ")
        .toLocaleLowerCase("uk-UA");
      return tokens.every((token) => {
        if (haystack.includes(token)) return true;
        if (token.length < 6) return false;
        return haystack.includes(token.slice(0, -2));
      });
    });
  }, [category, documents, query]);

  return (
    <div>
      <div className="paper-panel p-3 sm:p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.searchPlaceholder}
              aria-label={labels.searchLabel}
              className="h-12 rounded-lg border-[color:var(--input)] bg-paper/60 pl-10 pr-10 text-[14px] focus-visible:border-ring focus-visible:bg-card"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-ink-muted transition-colors hover:bg-secondary hover:text-ink"
                aria-label={labels.clear}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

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
                    ? "border-[color:var(--cat)] bg-[color:var(--cat)] text-white"
                    : "border-border bg-card text-ink-soft hover:border-[color:var(--cat-border)] hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    category === item.id ? "bg-white/80" : "cat-dot",
                  )}
                  aria-hidden="true"
                />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-ink-muted" aria-live="polite">
          {labels.found.replace("{count}", String(filtered.length))}
        </p>
        {(query || category !== "all") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary hover:text-accent"
          >
            <X className="size-3.5" aria-hidden="true" />
            {labels.clear}
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <DocumentCard key={item.doc.slug} data={item} createLabel={labels.create} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-[color:var(--input)] bg-card/60 px-6 py-14 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-secondary">
            <Search className="size-5 text-ink-muted" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-lg font-extrabold text-ink">{labels.emptyTitle}</h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-soft">{labels.emptyText}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-5"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            {labels.clear}
          </Button>
        </div>
      )}
    </div>
  );
}