"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Eye,
  FileDown,
  FileText,
  ListChecks,
  Loader2,
  LockKeyhole,
  PenLine,
  Printer,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { DocumentPaper } from "@/components/document-paper";
import { DocumentPreview, type DocumentPreviewHandle } from "@/components/document-preview";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { fileNameDate, formatUADate, inclusiveDays, isValidIsoDate } from "@/lib/date";
import { downloadBlob } from "@/lib/download";
import { documentDraftId, getDraft, removeDraft, saveDraft } from "@/lib/drafts";
import {
  FIELD_GROUPS,
  initialValues,
  isFieldVisible,
  todayIso,
  type DocumentDefinition,
  type DocumentField,
} from "@/lib/documents";
import { exampleFor } from "@/lib/document-examples";
import { buildDocumentModel, documentToText } from "@/lib/templates";
import { validateDocument } from "@/lib/validation";
import { amountInWordsUAH, formatUAHAmount, parseAmount } from "@/lib/words";
import { cn } from "@/lib/utils";

type DraftNotice = "restored" | "removed" | null;
type Busy = "pdf" | "docx" | null;

function draftKey(slug: string): string {
  return `blank:draft:v1:${slug}`;
}

function isFieldErrorVisible(
  field: DocumentField,
  errors: Record<string, string>,
  touched: Record<string, boolean>,
  values: Record<string, string>,
): boolean {
  const code = errors[field.name];
  if (!code) return false;
  return Boolean(touched[field.name] || values[field.name]?.trim());
}

export function DocumentWorkspace({
  doc,
  title,
}: {
  doc: DocumentDefinition;
  title: string;
}) {
  const t = useTranslations("Workspace");
  const tf = useTranslations("Form");
  const td = useTranslations("Docs");

  const [values, setValues] = useState<Record<string, string>>(() => initialValues(doc));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<DraftNotice>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"form" | "preview">("form");
  const [copied, setCopied] = useState(false);
  const previewRef = useRef<DocumentPreviewHandle | null>(null);
  const revealFrame = useRef<number | null>(null);

  const validation = useMemo(() => validateDocument(doc, values), [doc, values]);
  const model = useMemo(() => buildDocumentModel(doc, values), [doc, values]);
  const key = draftKey(doc.slug);
  const draftId = documentDraftId(doc.slug);
  const caveats = (td.raw(`${doc.slug}.caveats`) ?? []) as {
    text: string;
    linkText?: string;
    href?: string;
  }[];
  const nextSteps = (td.raw(`${doc.slug}.nextSteps`) ?? []) as string[];

  const pristine = useMemo(() => {
    const base = initialValues(doc);
    return doc.fields.every((field) => (values[field.name] ?? "") === (base[field.name] ?? ""));
  }, [doc, values]);

  const groups = useMemo(
    () =>
      FIELD_GROUPS.map((group) => ({
        group,
        fields: doc.fields.filter(
          (field) => field.group === group && isFieldVisible(field, values),
        ),
      })).filter((item) => item.fields.length > 0),
    [doc, values],
  );

  // Відновлення чернетки лише з відомих полів документа.
  // Відкладаємо на наступний такт, щоб не робити синхронний setState в effect.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = getDraft(draftId)?.data as { values?: Record<string, unknown> } | undefined;
        const raw = stored?.values ? null : window.localStorage.getItem(key);
        const parsed = stored?.values ?? (raw ? (JSON.parse(raw) as Record<string, unknown>) : null);
        if (parsed) {
          const restored = initialValues(doc);
          for (const field of doc.fields) {
            if (typeof parsed[field.name] === "string") {
              restored[field.name] = parsed[field.name] as string;
            }
          }
          setValues(restored);
          setHasDraft(true);
          setNotice("restored");
        }
      } catch {
        // Приватний режим або пошкоджена чернетка — просто працюємо без неї.
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId, key]);

  // Автозбереження з невеликою затримкою, щоб не писати на кожен символ.
  useEffect(() => {
    if (!hydrated || !dirty) return;
    const timer = window.setTimeout(() => {
      try {
        saveDraft({ id: draftId, kind: "document", title, data: { slug: doc.slug, values } });
        setHasDraft(true);
      } catch {
        // Мовчки лишаємося в режимі без чернетки.
      }
      setSaving(false);
      setDirty(false);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [dirty, doc.slug, draftId, hydrated, title, values]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => () => {
    if (revealFrame.current) cancelAnimationFrame(revealFrame.current);
  }, []);

  // Мобільна шторка блокує фон, але на десктопі сторінка прокручується як звичайно.
  useEffect(() => {
    if (mobileView !== "preview") return;
    const media = window.matchMedia("(max-width: 1023px)");
    const previous = document.body.style.overflow;
    const sync = () => {
      document.body.style.overflow = media.matches ? "hidden" : previous;
    };
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      document.body.style.overflow = previous;
    };
  }, [mobileView]);

  function update(name: string, value: string) {
    setValues((previous) => ({ ...previous, [name]: value }));
    if (revealFrame.current) cancelAnimationFrame(revealFrame.current);
    revealFrame.current = requestAnimationFrame(() => previewRef.current?.revealField(name));
    setDirty(true);
    setSaving(true);
    setError(null);
  }

  function touch(name: string) {
    setTouched((previous) => ({ ...previous, [name]: true }));
  }

  function markAllTouched() {
    const next: Record<string, boolean> = {};
    for (const field of doc.fields) next[field.name] = true;
    setTouched(next);
  }

  function reset() {
    if (!window.confirm(t("resetConfirm"))) return;
    try {
      removeDraft(draftId);
      window.localStorage.removeItem(key);
    } catch {
      // Нічого не робимо: скидання полів важливіше за сховище.
    }
    setValues(initialValues(doc));
    setTouched({});
    setHasDraft(false);
    setDirty(false);
    setSaving(false);
    setNotice("removed");
    setError(null);
    setMobileView("form");
  }

  function fillExample() {
    setValues({ ...initialValues(doc), ...exampleFor(doc.slug) });
    setTouched({});
    setDirty(true);
    setSaving(true);
    setError(null);
    setMobileView("form");
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(documentToText(model));
      setCopied(true);
    } catch {
      // Старий Safari чи заблокований Clipboard API — пробуємо класичний спосіб.
      const text = documentToText(model);
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      area.remove();
      if (ok) setCopied(true);
      else setError(t("error"));
    }
  }

  async function download(kind: "pdf" | "docx") {
    if (!validation.valid) {
      markAllTouched();
      return;
    }
    setBusy(kind);
    setError(null);
    try {
      const filename = `${doc.slug}-${fileNameDate()}.${kind === "pdf" ? "pdf" : "docx"}`;
      if (kind === "pdf") {
        const { generatePdfBlob } = await import("@/lib/pdf");
        downloadBlob(await generatePdfBlob(model), filename);
      } else {
        const { generateDocxBlob } = await import("@/lib/docx");
        downloadBlob(await generateDocxBlob(model), filename);
      }
    } catch (caught) {
      console.error(caught);
      setError(t("error"));
    } finally {
      setBusy(null);
    }
  }

  const statusText = saving
    ? t("saving")
    : notice === "removed"
      ? t("resetDone")
      : notice === "restored"
        ? t("restored")
        : hasDraft
          ? t("saved")
          : t("draftHint");

  const remainingHint = validation.valid
    ? t("ready")
    : validation.missingRequired > 0
      ? t("validHint", { count: validation.missingRequired })
      : t("invalidHint");

  const actions = (compact = false) => (
    <div className={cn("grid grid-cols-2 gap-2", compact && "gap-2")}>
      <Button
        type="button"
        size={compact ? "sm" : "default"}
        className="col-span-2 h-11 gap-2 px-3 text-[12px] sm:text-[13px]"
        disabled={busy !== null}
        onClick={() => download("pdf")}
        title={!validation.valid ? remainingHint : undefined}
      >
        {busy === "pdf" ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <FileDown className="size-4" aria-hidden="true" />
        )}
        {busy === "pdf" ? t("generatingPdf") : t("downloadPdf")}
      </Button>
      <Button
        type="button"
        variant="outline"
        size={compact ? "sm" : "default"}
        className="h-10 gap-1.5 border-[color:var(--input)] px-3 text-[11.5px]"
        disabled={busy !== null}
        onClick={() => download("docx")}
        title={!validation.valid ? remainingHint : undefined}
      >
        {busy === "docx" ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <FileText className="size-4" aria-hidden="true" />
        )}
        {busy === "docx" ? t("generatingWord") : t("downloadWord")}
      </Button>
      <Button
        type="button"
        variant="outline"
        size={compact ? "sm" : "default"}
        className="h-10 gap-1.5 px-3 text-[11.5px]"
        onClick={copyText}
      >
        {copied ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? t("copied") : t("copyText")}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={compact ? "sm" : "default"}
        className="h-9 gap-1.5 border border-border bg-card/50 px-3 text-[11.5px]"
        disabled={busy !== null}
        onClick={() => window.print()}
      >
        <Printer className="size-4" aria-hidden="true" />
        {t("print")}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size={compact ? "sm" : "default"}
        className="h-9 gap-1.5 border border-border bg-card/50 px-3 text-[11.5px]"
        onClick={reset}
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        {t("reset")}
      </Button>
      <p className="col-span-2 mt-0.5 text-center text-[9.5px] font-bold leading-4 text-ink-muted">
        {t("exportMeta", { date: formatUADate(doc.revisionDate) })}
      </p>
    </div>
  );

  function renderField(field: DocumentField) {
    const errorCode = validation.errors[field.name];
    const showError = isFieldErrorVisible(field, validation.errors, touched, values);
    const label = td(`${doc.slug}.fields.${field.name}`);
    // ПІБ не відмінюємо автоматично: підказуємо потрібний відмінок, але лишаємо текст редагованим.
    const nameHint =
      field.name === "managerName" || field.name === "applicantName" ? tf("nameCaseHint") : "";
    const hint = field.hint ? td(`${doc.slug}.hints.${field.name}`) : nameHint;
    const errorId = `${field.name}-error`;
    const warningId = `${field.name}-warning`;
    const helpId = `${field.name}-help`;
    const hintId = `${field.name}-hint`;
    const warningCode = validation.warnings[field.name];
    const amount = field.type === "money" ? parseAmount(values[field.name] ?? "") : null;
    const dateValue = values[field.name] ?? "";
    const showDate = field.type === "date" && isValidIsoDate(dateValue);
    const dateSpanDays =
      field.name === "days" && doc.dateRange
        ? inclusiveDays(values[doc.dateRange[0]] ?? "", values[doc.dateRange[1]] ?? "")
        : null;
    const showDateSpan = dateSpanDays !== null && dateSpanDays > 0;
    const describedBy = [
      showError ? errorId : null,
      warningCode ? warningId : null,
      amount || showDate || showDateSpan ? helpId : null,
      hint ? hintId : null,
    ]
      .filter(Boolean)
      .join(" ");

    const min =
      field.name === "dueDate"
        ? values.date
        : field.name === "receivedDate"
          ? values.purchaseDate
          : field.name === "endDate"
            ? values.startDate
            : undefined;
    const max =
      field.name === "startDate"
        ? values.endDate
        : field.maxDate === "today"
          ? todayIso()
          : field.notAfter?.map((name) => values[name]).find((value) => isValidIsoDate(value ?? ""));

    return (
      <div key={field.name} className={cn(field.span === 2 && "sm:col-span-2", "min-w-0")}>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <Label htmlFor={field.name}>
            {label}
            {field.required && (
              <span className="ml-0.5 text-destructive" aria-hidden="true">
                *
              </span>
            )}
          </Label>
          {field.required && <span className="sr-only">{tf("required")}</span>}
        </div>

        {hint && (
          <p id={hintId} className="mb-1.5 text-[10.5px] leading-4 text-ink-muted">
            {hint}
          </p>
        )}

        {field.type === "toggle" ? (
          <button
            type="button"
            id={field.name}
            name={field.name}
            role="switch"
            aria-checked={values[field.name] === "yes"}
            aria-invalid={showError}
            aria-describedby={describedBy || undefined}
            onClick={() => {
              const next = values[field.name] === "yes" ? "no" : "yes";
              update(field.name, next);
              touch(field.name);
              if (next === "yes") touch("receivedDate");
            }}
            className="inline-flex min-h-11 w-full items-center gap-3 rounded-md border border-[color:var(--input)] bg-card px-3.5 py-2 text-left text-sm font-bold text-ink transition-colors hover:border-[color:var(--ink-muted)]"
          >
            <span
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                values[field.name] === "yes"
                  ? "border-primary bg-primary"
                  : "border-[color:var(--input)] bg-secondary",
              )}
              aria-hidden="true"
            >
              <span
                className={cn(
                  "absolute left-0.5 size-4 rounded-full bg-card shadow-sm transition-transform",
                  values[field.name] === "yes" ? "translate-x-5" : "translate-x-0",
                )}
              />
            </span>
            <span>
              {td(
                `${doc.slug}.options.${field.name}.${values[field.name] === "yes" ? "yes" : "no"}`,
              )}
            </span>
          </button>
        ) : field.type === "textarea" ? (
          <Textarea
            id={field.name}
            name={field.name}
            value={values[field.name] ?? ""}
            rows={field.rows ?? 3}
            required={field.required}
            aria-required={field.required}
            aria-invalid={showError}
            aria-describedby={describedBy || undefined}
            onChange={(event) => update(field.name, event.target.value)}
            onBlur={() => touch(field.name)}
            placeholder={tf("textPlaceholder")}
          />
        ) : field.type === "select" ? (
          <Select
            value={values[field.name] || undefined}
            onValueChange={(value) => {
              update(field.name, value);
              touch(field.name);
            }}
          >
            <SelectTrigger
              id={field.name}
              name={field.name}
              aria-required={field.required}
              aria-invalid={showError}
              aria-describedby={describedBy || undefined}
            >
              <SelectValue placeholder={tf("selectPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {td(`${doc.slug}.options.${field.name}.${option.value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="relative">
            <Input
              id={field.name}
              name={field.name}
              type={field.type === "date" ? "date" : "text"}
              inputMode={field.type === "money" ? "decimal" : field.type === "number" ? "numeric" : undefined}
              value={values[field.name] ?? ""}
              required={field.required}
              aria-required={field.required}
              aria-invalid={showError}
              aria-describedby={describedBy || undefined}
              autoComplete={field.autoComplete}
              min={field.type === "number" ? field.min : min}
              max={field.type === "date" ? max : undefined}
              step={field.type === "number" ? field.step : undefined}
              placeholder={
                field.type === "money"
                  ? tf("amountPlaceholder")
                  : field.type === "date"
                    ? undefined
                    : tf("textPlaceholder")
              }
              onChange={(event) => update(field.name, event.target.value)}
              onBlur={() => touch(field.name)}
              className={cn(
                field.type === "money" && "pr-12 font-document text-[15px]",
                field.type === "date" && "font-document text-[13px]",
              )}
            />
            {field.type === "money" && (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-document text-[11px] text-ink-muted">
                грн
              </span>
            )}
          </div>
        )}

        {showError && (
          <p
            id={errorId}
            role="alert"
            className="mt-1.5 flex items-start gap-1.5 text-[10.5px] font-bold leading-4 text-destructive"
          >
            <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            {tf(errorCode as "required")}
          </p>
        )}

        {warningCode && (
          <p
            id={warningId}
            role="status"
            className="mt-1.5 flex items-start gap-1.5 text-[10.5px] font-bold leading-4 text-[color:var(--warning)]"
          >
            <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            {tf(warningCode as "qualityWindowWarning")}
          </p>
        )}

        {amount !== null && amount > 0 && (
          <p id={helpId} className="mt-1.5 break-words font-document text-[10px] leading-5 text-ink-muted">
            <span className="font-bold text-ink-soft">{formatUAHAmount(amount)} грн</span>
            {" — "}
            {amountInWordsUAH(amount)}
          </p>
        )}

        {showDate && (
          <p id={helpId} className="mt-1.5 font-document text-[10px] text-ink-muted">
            {formatUADate(dateValue)}
          </p>
        )}

        {showDateSpan && (
          <p id={helpId} className="mt-1.5 text-[10px] font-bold text-ink-muted">
            {t("dateSpan", { count: dateSpanDays })}
          </p>
        )}
      </div>
    );
  }

  return (
    <div data-category={doc.category}>
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/70 p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("form")}
          aria-pressed={mobileView === "form"}
          className={cn(
            "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-[13px] font-extrabold transition-colors",
            mobileView === "form" ? "bg-card text-ink shadow-soft" : "text-ink-muted",
          )}
        >
          <PenLine className="size-4" aria-hidden="true" />
          {t("mobileForm")}
        </button>
        <button
          type="button"
          onClick={() => setMobileView("preview")}
          aria-pressed={mobileView === "preview"}
          className={cn(
            "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-[13px] font-extrabold transition-colors",
            mobileView === "preview" ? "bg-card text-ink shadow-soft" : "text-ink-muted",
          )}
        >
          <Eye className="size-4" aria-hidden="true" />
          {t("mobilePreview")}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-8">
        <form
          noValidate
          onSubmit={(event) => event.preventDefault()}
          onFocusCapture={(event) => {
            const name = (event.target as HTMLElement & { name?: string }).name;
            if (name) previewRef.current?.revealField(name);
          }}
          aria-label={t("formTitle")}
          className={cn("paper-panel overflow-hidden", mobileView === "preview" && "hidden lg:block")}
        >
          <div className="border-b border-border bg-surface/60 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-[-0.01em] text-ink">
                    <PenLine className="size-4 shrink-0 text-[color:var(--cat)]" aria-hidden="true" />
                    {t("formTitle")}
                  </h2>
                  <p className="mt-1 text-[11.5px] text-ink-muted">{t("formSubtitle")}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 px-2.5 text-[11px]"
                  onClick={fillExample}
                >
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {t("fillExample")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1.5 px-2.5 text-[11px]"
                  onClick={reset}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {t("reset")}
                </Button>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/70 pt-2.5">
              <p
                className={cn(
                  "inline-flex items-center gap-1.5 text-[10px] font-bold",
                  hasDraft ? "text-[color:var(--success)]" : "text-ink-muted",
                )}
                aria-live="polite"
              >
                {saving ? (
                  <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                ) : hasDraft ? (
                  <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                ) : (
                  <LockKeyhole className="size-3" aria-hidden="true" />
                )}
                {statusText}
              </p>
              <span className="hidden items-center gap-1 text-[9.5px] font-bold text-ink-muted sm:inline-flex">
                <LockKeyhole className="size-2.5" aria-hidden="true" />
                {t("privacyStrong")}
              </span>
            </div>
          </div>

          <div className="divide-y divide-border/70">
            {groups.map(({ group, fields }) => (
              <section key={group} className="p-4 sm:p-5">
                <h3 className="mb-3 flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.15em] text-ink-muted">
                  <span className="size-1.5 rounded-full cat-dot" aria-hidden="true" />
                  {tf(`groups.${group}`)}
                </h3>
                <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">{fields.map(renderField)}</div>
              </section>
            ))}
          </div>

          <div className="border-t border-border bg-surface/60 p-4 sm:p-5">
            <p
              className={cn(
                "mb-3 flex items-center gap-1.5 text-[11px] font-bold leading-4",
                validation.valid ? "text-[color:var(--success)]" : "text-ink-muted",
              )}
            >
              {validation.valid ? (
                <Check className="size-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
              ) : (
                <span className="size-1.5 shrink-0 rounded-full bg-[color:var(--warning)]" aria-hidden="true" />
              )}
              {remainingHint}
            </p>
            {actions()}
            {error && (
              <p className="mt-2.5 flex items-start gap-1.5 text-[11px] font-bold text-destructive" role="alert">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
          </div>
        </form>

        <div
          className={cn(
            "min-w-0",
            mobileView === "form" && "hidden lg:block",
            mobileView === "preview" &&
              "fixed inset-0 z-[110] flex h-[100dvh] flex-col bg-background p-2 lg:static lg:z-auto lg:block lg:h-auto lg:bg-transparent lg:p-0",
          )}
        >
          <div className="mb-2 grid shrink-0 grid-cols-2 gap-1 rounded-lg border border-border bg-secondary/70 p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView("form")}
              className="inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-[12px] font-extrabold text-ink-muted"
            >
              <PenLine className="size-3.5" aria-hidden="true" />
              {t("mobileForm")}
            </button>
            <button
              type="button"
              onClick={() => setMobileView("preview")}
              aria-current="page"
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-card py-2.5 text-[12px] font-extrabold text-ink shadow-soft"
            >
              <Eye className="size-3.5" aria-hidden="true" />
              {t("mobilePreview")}
            </button>
          </div>
          <div className="min-h-0 flex-1 lg:static">
            <DocumentPreview
              ref={previewRef}
              model={model}
              doc={doc}
              values={values}
              label={t("previewTitle")}
              pristine={pristine}
              busy={busy}
              copied={copied}
              onDownloadPdf={() => void download("pdf")}
              onDownloadWord={() => void download("docx")}
              onCopyText={() => void copyText()}
              onPrint={() => window.print()}
              fill={mobileView === "preview"}
            />
          </div>
        </div>
      </div>

      {caveats.length > 0 && (
        <section className="mt-5 rounded-xl border border-[color:var(--warning-border)] bg-[color:var(--warning-surface)] p-4 sm:p-5" aria-labelledby="caveats-title">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[color:var(--warning)]" aria-hidden="true" />
            <div className="min-w-0">
              <h2 id="caveats-title" className="text-[13.5px] font-extrabold text-ink">{t("caveatsTitle")}</h2>
              <p className="mt-0.5 text-[11px] leading-4 text-ink-soft">{t("caveatsSubtitle")}</p>
            </div>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {caveats.map((item) => (
              <li key={item.text} className="flex items-start gap-2 text-[12px] leading-5 text-ink-soft">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[color:var(--warning)]" aria-hidden="true" />
                <span>
                  {item.text}
                  {item.href && item.linkText && (
                    <Link href={item.href} className="ml-1 inline-flex items-center gap-0.5 font-extrabold text-[color:var(--warning)] underline underline-offset-2 hover:no-underline">
                      {item.linkText}
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {nextSteps.length > 0 && (
        <section className="mt-4 rounded-xl border border-border bg-card p-4 shadow-soft sm:p-5" aria-labelledby="next-steps-title">
          <div className="flex items-center gap-2">
            <ListChecks className="size-4 text-[color:var(--finance)]" aria-hidden="true" />
            <h2 id="next-steps-title" className="text-[13.5px] font-extrabold text-ink">{t("nextStepsTitle")}</h2>
          </div>
          <ol className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {nextSteps.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5 text-[12px] leading-5 text-ink-soft">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-[9.5px] font-extrabold text-ink">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="print-root hidden" aria-hidden="true">
        <DocumentPaper model={model} label={title} pristine={pristine} />
      </div>
    </div>
  );
}