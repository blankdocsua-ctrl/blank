"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowUpDown,
  BriefcaseBusiness,
  Check,
  FileText,
  HardDrive,
  HelpCircle,
  Mail,
  Pencil,
  ReceiptText,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { UndoToast } from "@/components/undo-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DRAFTS_EVENT,
  clearDrafts,
  draftHref,
  draftsBytes,
  formatBytes,
  readDrafts,
  removeDraft,
  renameDraft,
  restoreDraft,
  restoreDrafts,
  type DraftKind,
  type DraftRecord,
} from "@/lib/drafts";
import { cn } from "@/lib/utils";

const TYPE_KEY: Record<DraftKind, "typeDocument" | "typeResume" | "typeLetter" | "typeInvoice"> = {
  document: "typeDocument",
  resume: "typeResume",
  letter: "typeLetter",
  invoice: "typeInvoice",
};

function TypeIcon({ kind }: { kind: DraftKind }) {
  if (kind === "document") return <FileText className="size-4" aria-hidden="true" />;
  if (kind === "resume") return <BriefcaseBusiness className="size-4" aria-hidden="true" />;
  if (kind === "letter") return <Mail className="size-4" aria-hidden="true" />;
  return <ReceiptText className="size-4" aria-hidden="true" />;
}

type Sort = "updated" | "created" | "title";

export function DraftsManager() {
  const t = useTranslations("Drafts");
  const locale = useLocale();
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [bytes, setBytes] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<DraftKind | "all">("all");
  const [sort, setSort] = useState<Sort>("updated");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [undo, setUndo] = useState<{ message: string; restore: () => void } | null>(null);
  const closeUndo = useCallback(() => setUndo(null), []);

  const refresh = useCallback(() => {
    setDrafts(readDrafts());
    setBytes(draftsBytes());
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      refresh();
      setHydrated(true);
    }, 0);
    const onChange = () => refresh();
    window.addEventListener(DRAFTS_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(DRAFTS_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refresh]);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [locale],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    const items = drafts.filter((draft) => {
      if (kind !== "all" && draft.kind !== kind) return false;
      if (!needle) return true;
      return `${draft.title} ${t(TYPE_KEY[draft.kind])}`.toLocaleLowerCase(locale).includes(needle);
    });
    return items.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title, locale);
      if (sort === "created") return b.createdAt.localeCompare(a.createdAt);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [drafts, kind, locale, query, sort, t]);

  const help = t.raw("help") as { q: string; a: string }[];
  const totalBytes = 5 * 1024 * 1024;
  const percent = Math.min(100, Math.round((bytes / totalBytes) * 100));

  function startRename(draft: DraftRecord) {
    setEditingId(draft.id);
    setEditingTitle(draft.title);
  }

  function commitRename() {
    if (!editingId) return;
    const clean = editingTitle.trim();
    if (clean) renameDraft(editingId, clean);
    setEditingId(null);
    setEditingTitle("");
    refresh();
  }

  function onRenameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    commitRename();
  }

  function deleteDraft(draft: DraftRecord) {
    const removed = removeDraft(draft.id);
    refresh();
    if (!removed) return;
    setUndo({
      message: t("deleted"),
      restore: () => {
        restoreDraft(removed);
        refresh();
      },
    });
  }

  function clearAll() {
    const all = clearDrafts();
    setConfirmClear(false);
    refresh();
    if (all.length === 0) return;
    setUndo({
      message: t("deletedMany", { count: all.length }),
      restore: () => {
        restoreDrafts(all);
        refresh();
      },
    });
  }

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="max-w-3xl">
        <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-[color:var(--finance)]">{t("eyebrow")}</p>
        <h1 className="mt-2 text-h1 font-extrabold leading-[1.08] tracking-[-0.03em] text-ink sm:text-h1">{t("title")}</h1>
        <p className="mt-2 text-caption leading-normal text-ink-soft sm:text-sm">{t("intro")}</p>
      </header>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[210px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              aria-label={t("searchLabel")}
              className="h-10 pl-9"
            />
          </div>
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as Sort)}
              aria-label={t("sortLabel")}
              className="h-10 appearance-none rounded-md border border-input bg-card pl-8 pr-8 text-caption font-bold text-ink outline-none focus:border-ring focus:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <option value="updated">{t("sortUpdated")}</option>
              <option value="created">{t("sortCreated")}</option>
              <option value="title">{t("sortTitle")}</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1.5 text-micro font-bold text-ink-soft">
            <HardDrive className="size-3" aria-hidden="true" />
            {t("storageUsed", { size: formatBytes(bytes) })}
          </span>
          {drafts.length > 0 && (
            <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 text-destructive" onClick={() => setConfirmClear(true)}>
              <Trash2 className="size-3.5" aria-hidden="true" />
              {t("clearAll")}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label={t("filterLabel")}>
        {(["all", "document", "resume", "letter", "invoice"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={kind === value}
            onClick={() => setKind(value)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-micro font-extrabold transition-colors",
              kind === value ? "border-ink bg-ink text-card" : "border-border bg-card text-ink-soft hover:border-ink/30 hover:text-ink",
            )}
          >
            {value === "all" ? t("filterAll") : t(TYPE_KEY[value])}
            {value !== "all" && <span className="ml-1 tabular-nums text-ink-muted">{drafts.filter((draft) => draft.kind === value).length}</span>}
          </button>
        ))}
      </div>

      {!hydrated ? (
        <div className="mt-6 space-y-2" aria-busy="true">
          {[0, 1, 2].map((item) => <div key={item} className="h-[74px] animate-pulse rounded-lg border border-border bg-card/70" />)}
        </div>
      ) : drafts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[color:var(--input)] bg-card/60 px-5 py-10 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-[color:var(--finance-soft)] text-[color:var(--finance)]">
            <FileText className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-extrabold text-ink">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-caption leading-normal text-ink-soft">{t("emptyText")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/#documents" className="inline-flex h-9 items-center rounded-md bg-ink px-3 text-caption font-extrabold text-card transition-colors hover:bg-ink/90">{t("filterDocument")}</Link>
            <Link href="/tools/invoice" className="inline-flex h-9 items-center rounded-md border border-border bg-card px-3 text-caption font-extrabold text-ink transition-colors hover:border-ink/30">{t("filterInvoice")}</Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-[color:var(--input)] bg-card/60 px-5 py-8 text-center">
          <h2 className="text-sm font-extrabold text-ink">{t("noResults")}</h2>
          <p className="mt-1 text-caption text-ink-soft">{t("noResultsText")}</p>
          <Button type="button" size="sm" variant="outline" className="mt-3 h-8" onClick={() => { setQuery(""); setKind("all"); }}>{t("filterAll")}</Button>
        </div>
      ) : (
        <ul className="mt-4 space-y-2" aria-label={t("title")}>
          {filtered.map((draft) => (
            <li key={draft.id} className="rounded-lg border border-border bg-card p-3 shadow-soft transition-colors hover:border-[color:var(--finance-border)] sm:p-3.5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-ink-soft">
                  <TypeIcon kind={draft.kind} />
                </span>
                <div className="min-w-0 flex-1">
                  {editingId === draft.id ? (
                    <form onSubmit={onRenameSubmit} className="flex items-center gap-1.5">
                      <Input
                        autoFocus
                        value={editingTitle}
                        onChange={(event) => setEditingTitle(event.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            event.preventDefault();
                            setEditingId(null);
                          }
                        }}
                        aria-label={t("renameLabel")}
                        maxLength={120}
                        className="h-8 text-caption"
                      />
                      <button type="submit" aria-label={t("save")} className="grid size-7 shrink-0 place-items-center rounded text-[color:var(--success)] hover:bg-[color:var(--success-soft)]"><Check className="size-4" aria-hidden="true" /></button>
                      <button type="button" aria-label={t("cancel")} onClick={() => setEditingId(null)} className="grid size-7 shrink-0 place-items-center rounded text-ink-muted hover:bg-secondary"><X className="size-4" aria-hidden="true" /></button>
                    </form>
                  ) : (
                    <Link href={draftHref(draft)} className="block truncate text-body font-extrabold text-ink underline-offset-2 hover:underline">
                      {draft.title || t("noName")}
                    </Link>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro font-bold text-ink-muted">
                    <span className="rounded-full bg-secondary px-1.5 py-0.5">{t(TYPE_KEY[draft.kind])}</span>
                    <span>{t("updated", { date: dateFormatter.format(new Date(draft.updatedAt)) })}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <Link href={draftHref(draft)} aria-label={t("open")} className="grid size-8 place-items-center rounded-md text-ink-soft transition-colors hover:bg-secondary hover:text-ink">
                    <FileText className="size-3.5" aria-hidden="true" />
                  </Link>
                  <button type="button" aria-label={t("rename")} onClick={() => startRename(draft)} className="grid size-8 place-items-center rounded-md text-ink-soft transition-colors hover:bg-secondary hover:text-ink">
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" aria-label={t("delete")} onClick={() => deleteDraft(draft)} className="grid size-8 place-items-center rounded-md text-destructive transition-colors hover:bg-destructive/10">
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-9 border-t border-border pt-7">
        <div className="flex items-center gap-2">
          <HelpCircle className="size-4 text-ink-muted" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-ink">{t("helpTitle")}</h2>
        </div>
        <Accordion type="single" collapsible className="mt-2">
          {help.map((item, index) => (
            <AccordionItem key={item.q} value={`drafts-help-${index}`}>
              <AccordionTrigger className="text-body font-bold">{item.q}</AccordionTrigger>
              <AccordionContent className="max-w-[70ch] text-body text-ink-soft">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[color:var(--finance)]" aria-hidden="true" />
            <h2 className="text-caption font-extrabold text-ink">{t("localTitle")}</h2>
          </div>
          <p className="mt-1.5 text-caption leading-normal text-ink-soft">{t("localText")}</p>
          <p className="mt-2 text-micro leading-hint text-ink-muted">{t("storageHint")}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="size-4 text-ink-muted" aria-hidden="true" />
              <h2 className="text-caption font-extrabold text-ink">{t("storageUsed", { size: formatBytes(bytes) })}</h2>
            </div>
            <span className="text-micro font-bold tabular-nums text-ink-muted">{percent}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t("storageUsed", { size: formatBytes(bytes) })}>
            <div className="h-full rounded-full bg-[color:var(--finance)] transition-[width]" style={{ width: `${Math.max(percent, bytes > 0 ? 1 : 0)}%` }} />
          </div>
          <p className="mt-2 text-micro leading-hint text-ink-muted">{t("storageHint")}</p>
        </div>
      </section>

      {confirmClear && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby="clear-drafts-title">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-lift">
            <h2 id="clear-drafts-title" className="text-base font-extrabold text-ink">{t("clearConfirm")}</h2>
            <p className="mt-2 text-caption leading-normal text-ink-soft">{t("clearText", { count: drafts.length })}</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" size="sm" variant="outline" className="h-9" onClick={() => setConfirmClear(false)}>{t("cancel")}</Button>
              <Button type="button" size="sm" variant="destructive" className="h-9" onClick={clearAll}>{t("clearYes")}</Button>
            </div>
          </div>
        </div>
      )}

      {undo && <UndoToast message={undo.message} actionLabel={t("undo")} onAction={() => { undo.restore(); setUndo(null); }} onClose={closeUndo} />}
    </div>
  );
}
