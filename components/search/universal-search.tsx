"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Command, FileText, Search, Wrench, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { DOCUMENTS } from "@/lib/documents";
import { INDEX_TOOLS, toolCardKey } from "@/lib/tools";
import { cn } from "@/lib/utils";

type Result = {
  type: "document" | "tool";
  slug: string;
  title: string;
  short: string;
  category: string;
  href: string;
};

function normalize(value: string): string {
  return value.toLocaleLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
}

function stem(token: string): string {
  // Простий префіксний збіг: українські та польські закінчення не заважають пошуку.
  return token.length >= 6 ? token.slice(0, 5) : token;
}

function highlight(text: string, tokens: string[]): ReactNode {
  const stems = [...new Set(tokens.map(stem))];
  if (!stems.length) return text;
  return text.split(/([\p{L}\p{N}]+)/gu).map((part, index) => {
    const normalized = normalize(part);
    return stems.some((item) => normalized.startsWith(item))
      ? <mark key={`${part}-${index}`} className="rounded bg-[color:var(--warning-soft)] px-0.5 text-ink">{part}</mark>
      : <span key={`${part}-${index}`}>{part}</span>;
  });
}

export function UniversalSearch() {
  const t = useTranslations("Search");
  const td = useTranslations("Docs");
  const tt = useTranslations("Tools");
  const tc = useTranslations("Categories");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const all = useMemo<Result[]>(() => {
    const documents = DOCUMENTS.map((doc) => ({
      type: "document" as const,
      slug: doc.slug,
      title: td(`${doc.slug}.title`),
      short: td(`${doc.slug}.short`),
      category: tc(doc.category),
      href: `/documents/${doc.slug}`,
    }));
    const tools = INDEX_TOOLS.map((tool) => {
      const cardKey = toolCardKey(tool.slug);
      return {
        type: "tool" as const,
        slug: tool.slug,
        title: tt(`items.${cardKey}.title`),
        short: tt(`items.${cardKey}.short`),
        category: tt(`categories.${tool.category}`),
        href: `/tools/${tool.slug}`,
      };
    });
    return [...documents, ...tools];
  }, [td, tc, tt]);

  const tokens = useMemo(() => normalize(query).split(/\s+/).filter(Boolean), [query]);
  const results = useMemo(() => tokens.length
    ? all.filter((item) => {
        const haystack = normalize([item.title, item.short, item.category, item.slug].join(" "));
        return tokens.every((token) => haystack.includes(token) || (token.length >= 6 && haystack.includes(stem(token))));
      }).slice(0, 12)
    : [], [all, tokens]);
  const grouped = [
    { type: "document" as const, label: t("documents"), items: results.filter((item) => item.type === "document") },
    { type: "tool" as const, label: t("tools"), items: results.filter((item) => item.type === "tool") },
  ].filter((group) => group.items.length);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  const go = useCallback((result: Result | undefined) => {
    if (!result) return;
    close();
    router.push(result.href);
  }, [close, router]);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  useEffect(() => {
    if (!open) return;
    const hadClass = document.body.classList.contains("search-open");
    document.body.classList.add("search-open");
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((value) => Math.min(results.length - 1, value + 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((value) => Math.max(0, value - 1));
      }
      if (event.key === "Enter" && results[active]) {
        event.preventDefault();
        go(results[active]);
      }
      if (event.key === "Tab") {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button, [href], input");
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      if (!hadClass) document.body.classList.remove("search-open");
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, results, active, close, go]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card/70 px-2.5 text-[11px] font-bold text-ink-muted transition-colors hover:border-[color:var(--input)] hover:text-ink sm:px-3"
        aria-label={t("open")}
      >
        <Search className="size-3.5" aria-hidden="true" />
        <span className="hidden xl:inline">{t("placeholderShort")}</span>
        <kbd className="ml-1 hidden items-center gap-0.5 rounded border border-border bg-secondary/60 px-1 py-0.5 font-mono text-[9px] text-ink-muted sm:inline-flex">
          <Command className="size-2.5" aria-hidden="true" />K
        </kbd>
      </button>

      {open ? (
        <div className="fixed inset-0 z-[90] flex items-start justify-center bg-primary/35 px-3 pt-[12vh] backdrop-blur-sm sm:px-5" onMouseDown={close}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("title")}
            className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-[color:var(--card)] shadow-lift"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-border px-3.5">
              <Search className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => { setQuery(event.target.value); setActive(0); }}
                placeholder={t("placeholder")}
                aria-label={t("placeholder")}
                className="h-12 min-w-0 flex-1 rounded-sm bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              />
              <button type="button" onClick={close} aria-label={t("close")} className="rounded p-1.5 text-ink-muted transition-colors hover:bg-secondary hover:text-ink">
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[58vh] overflow-y-auto p-2">
              {!query.trim() ? (
                <div className="px-3 py-8 text-center">
                  <p className="text-[12px] font-bold text-ink">{t("emptyQuery")}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">{t("emptyHint")}</p>
                </div>
              ) : !results.length ? (
                <div className="px-3 py-8 text-center">
                  <p className="text-[12px] font-bold text-ink">{t("noResults")}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">{t("noResultsHint")}</p>
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.type} className="mb-1">
                    <p className="px-2.5 pb-1 pt-2 text-[9px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">{group.label}</p>
                    {group.items.map((item) => {
                      const index = results.indexOf(item);
                      return (
                        <button
                          key={`${item.type}-${item.slug}`}
                          type="button"
                          onClick={() => go(item)}
                          onMouseEnter={() => setActive(index)}
                          className={cn(
                            "flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors",
                            active === index ? "bg-secondary/70" : "hover:bg-secondary/40",
                          )}
                        >
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded border border-border bg-card text-ink-muted">
                            {item.type === "document" ? <FileText className="size-3.5" aria-hidden="true" /> : <Wrench className="size-3.5" aria-hidden="true" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[12px] font-extrabold text-ink">{highlight(item.title, tokens)}</span>
                            <span className="mt-0.5 block truncate text-[10px] text-ink-muted">{item.category} · {highlight(item.short, tokens)}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border px-3.5 py-2 text-[9px] font-bold text-ink-muted">
              <span>{t("hint")}</span>
              <span className="font-mono">Esc</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
