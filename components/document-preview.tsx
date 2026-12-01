"use client";

import {
  createPortal,
} from "react-dom";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Maximize2,
  Minimize2,
  Minus,
  MoveHorizontal,
  Plus,
  Printer,
  Scan,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { DocumentDownloadActions } from "@/components/document-download-actions";
import { DocumentPaper } from "@/components/document-paper";
import { Button } from "@/components/ui/button";
import { formatUADate, isValidIsoDate } from "@/lib/date";
import type { DocumentDefinition } from "@/lib/documents";
import type { ExportFormat } from "@/lib/export-formats";
import type { DocumentBlock, DocumentModel } from "@/lib/templates";
import { amountInWordsUAH, formatUAHAmount, parseAmount } from "@/lib/words";
import { cn } from "@/lib/utils";

const SHEET_W = 794;
const SHEET_H = 1123;
const PAGE_GAP = 24;
/* 80% — найменший масштаб, за якого 11,5 pt аркуша дає ≥12 px на екрані. */
const MIN_ZOOM = 80;
const MAX_ZOOM = 200;

type Page = DocumentBlock[];

export type DocumentPreviewHandle = {
  revealField: (name: string) => void;
};

type Props = {
  model: DocumentModel;
  doc: DocumentDefinition;
  values: Record<string, string>;
  label: string;
  pristine: boolean;
  busy: ExportFormat | null;
  copied: boolean;
  onDownload: (format: ExportFormat) => void;
  onCopyText: () => void;
  onPrint: () => void;
  fill?: boolean;
};

function blockText(block: DocumentBlock): string {
  switch (block.kind) {
    case "title":
    case "meta":
    case "paragraph":
      return block.text;
    case "header":
      return block.lines.join(" ");
    case "signatures":
      return [block.lead ?? "", ...block.items.map((item) => item.text)].join(" ");
    default:
      return "";
  }
}

/**
 * Як значення поля виглядає в готовому документі.
 * Дати й суми в тексті відформатовані, тому порівнюємо не лише сирий ввід.
 */
function tokensForField(fieldName: string, doc: DocumentDefinition, values: Record<string, string>): string[] {
  const raw = values[fieldName]?.trim() ?? "";
  if (!raw) return [];
  const tokens = [raw];
  const field = doc.fields.find((item) => item.name === fieldName);
  if (field?.type === "date" && isValidIsoDate(raw)) {
    const formatted = formatUADate(raw);
    tokens.push(formatted);
    if (formatted.endsWith(" р.")) tokens.push(`${formatted.slice(0, -2)}року`);
    tokens.push(`${raw.slice(8, 10)}.${raw.slice(5, 7)}.${raw.slice(0, 4)}`);
  }
  if (field?.type === "money") {
    const amount = parseAmount(raw);
    if (amount !== null && amount > 0) {
      tokens.push(formatUAHAmount(amount), amountInWordsUAH(amount));
    }
  }
  return tokens;
}

/** Поле вважається пов'язаним із фрагментом, якщо його значення видно в тексті. */
function fieldsForBlocks(blocks: DocumentBlock[], doc: DocumentDefinition, values: Record<string, string>): string[][] {
  const signatureFields = doc.fields
    .filter((field) => /name|signature|position|author|director|representative|signer/i.test(field.name))
    .map((field) => field.name);
  return blocks.map((block) => {
    const text = blockText(block).toLocaleLowerCase();
    const matched = doc.fields
      .filter((field) =>
        tokensForField(field.name, doc, values).some(
          (token) => token.length >= 2 && text.includes(token.toLocaleLowerCase()),
        ),
      )
      .map((field) => field.name);
    if (block.kind === "meta") matched.push(...["date", "city"].filter((name) => doc.fields.some((field) => field.name === name)));
    if (block.kind === "signatures") matched.push(...signatureFields);
    return [...new Set(matched)];
  });
}

/** Довгий абзац ділимо на частини, інакше він не влізе в жодну сторінку. */
function splitParagraph(block: DocumentBlock, ratio: number): [DocumentBlock, DocumentBlock] | null {
  if (block.kind !== "paragraph") return null;
  const text = block.text.trim();
  if (text.length < 80) return null;
  let cut = Math.floor(text.length * Math.min(0.92, Math.max(0.12, ratio)));
  if (cut <= 0 || cut >= text.length) return null;
  const space = text.lastIndexOf(" ", cut);
  if (space > cut * 0.6) cut = space;
  const head = text.slice(0, cut).trim();
  const tail = text.slice(cut).trim();
  if (!head || !tail) return null;
  return [
    { kind: "paragraph", text: head },
    { kind: "paragraph", text: tail },
  ];
}

function splitPages(model: DocumentModel, sheet: HTMLElement | null): Page[] {
  if (!model.blocks.length) return [[]];
  const body = sheet?.querySelector(".doc-body");
  if (!body) return [model.blocks];
  const style = sheet ? getComputedStyle(sheet) : null;
  const available = SHEET_H - Number.parseFloat(style?.paddingTop ?? "75.6") - Number.parseFloat(style?.paddingBottom ?? "75.6");
  const children = Array.from(body.children) as HTMLElement[];
  const heights = model.blocks.map((_, index) => {
    const element = children[index];
    if (!element) return 0;
    const computed = getComputedStyle(element);
    return element.getBoundingClientRect().height + Number.parseFloat(computed.marginTop) + Number.parseFloat(computed.marginBottom);
  });

  const pages: Page[] = [];
  let current: Page = [];
  let used = 0;
  const queue = model.blocks.map((block, index) => ({ block, height: heights[index] ?? 0 }));

  while (queue.length) {
    const item = queue.shift()!;
    if (used + item.height <= available || item.height <= 0.5) {
      current.push(item.block);
      used += item.height;
      continue;
    }
    if (current.length) {
      pages.push(current);
      current = [];
      used = 0;
      queue.unshift(item);
      continue;
    }
    // Блок сам більший за сторінку — ріжемо абзац із запасом 8%.
    const ratio = ((available - used) / item.height) * 0.92;
    const parts = splitParagraph(item.block, ratio);
    if (!parts) {
      current.push(item.block);
      used += item.height;
      continue;
    }
    const headLength = parts[0].kind === "paragraph" ? parts[0].text.length : 1;
    const totalLength = headLength + (parts[1].kind === "paragraph" ? parts[1].text.length : 1);
    const headHeight = item.height * (headLength / totalLength);
    queue.unshift({ block: parts[1], height: item.height - headHeight });
    queue.unshift({ block: parts[0], height: headHeight });
  }
  if (current.length) pages.push(current);
  return pages.length ? pages : [[]];
}

const PreviewPane = forwardRef<DocumentPreviewHandle, {
  pages: Page[];
  pageFields: string[][][];
  pristine: boolean;
  fullscreen?: boolean;
  fill?: boolean;
  onFullscreen?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}>(function PreviewPane({ pages, pageFields, pristine, fullscreen = false, fill = false, onFullscreen }, ref) {
  const t = useTranslations("Preview");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(fullscreen ? 100 : MIN_ZOOM);
  const [fitMode, setFitMode] = useState<"width" | "page" | "custom">(fullscreen ? "custom" : "width");
  const [page, setPage] = useState(1);
  const zoomRef = useRef(zoom);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scale = zoom / 100;
  const total = Math.max(1, pages.length);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element || fitMode === "custom") return;
    const apply = () => {
      const width = Math.max(1, element.clientWidth - 32);
      const height = Math.max(1, element.clientHeight - 24);
      const widthScale = width / SHEET_W;
      const pageHeight = total * SHEET_H + (total - 1) * PAGE_GAP;
      const pageScale = Math.min(widthScale, height / pageHeight);
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round((fitMode === "width" ? widthScale : pageScale) * 100)));
      setZoom(next);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    return () => observer.disconnect();
  }, [fitMode, total]);

  useEffect(() => {
    if (page > total) setPage(total);
  }, [page, total]);

  useImperativeHandle(ref, () => ({
    revealField(name: string) {
      const element = scrollRef.current;
      if (!element) return;
      const target = element.querySelector<HTMLElement>(`[data-doc-field~="${name}"]`);
      if (!target) return;
      const box = element.getBoundingClientRect();
      const targetBox = target.getBoundingClientRect();
      const top = element.scrollTop + targetBox.top - box.top - 28;
      element.scrollTo({ top: Math.max(0, top), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      target.classList.remove("doc-fragment-flash");
      void target.offsetWidth;
      target.classList.add("doc-fragment-flash");
      if (flashTimer.current) clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => target.classList.remove("doc-fragment-flash"), 660);
    },
  }), []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    let startDistance = 0;
    let startZoom = zoomRef.current;
    const distance = (touches: TouchList) => Math.hypot(
      touches[0].clientX - touches[1].clientX,
      touches[0].clientY - touches[1].clientY,
    );
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      startDistance = distance(event.touches);
      startZoom = zoomRef.current;
      setFitMode("custom");
    };
    const onMove = (event: TouchEvent) => {
      if (event.touches.length !== 2 || !startDistance) return;
      event.preventDefault();
      const ratio = distance(event.touches) / startDistance;
      setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(startZoom * ratio))));
    };
    const onEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) startDistance = 0;
    };
    element.addEventListener("touchstart", onStart, { passive: true });
    element.addEventListener("touchmove", onMove, { passive: false });
    element.addEventListener("touchend", onEnd, { passive: true });
    element.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      element.removeEventListener("touchstart", onStart);
      element.removeEventListener("touchmove", onMove);
      element.removeEventListener("touchend", onEnd);
      element.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  function goToPage(next: number) {
    const element = scrollRef.current;
    const clamped = Math.max(1, Math.min(total, next));
    setPage(clamped);
    if (!element) return;
    const target = element.querySelector<HTMLElement>(`[data-preview-page="${clamped}"]`);
    if (!target) return;
    const box = element.getBoundingClientRect();
    const targetBox = target.getBoundingClientRect();
    element.scrollTo({ top: element.scrollTop + targetBox.top - box.top - 12, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  const controls = (
    <div
      role="toolbar"
      aria-label={t("toolbar")}
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-1 gap-y-1.5 border-b border-border bg-card/95 px-2 py-1.5",
        fullscreen ? "rounded-t-lg" : "rounded-t-lg",
      )}
    >
      <div className="flex items-center gap-1">
      <button type="button" onClick={() => { setFitMode("custom"); setZoom((value) => Math.max(MIN_ZOOM, value - 10)); }} className="preview-control" aria-label={t("zoomOut")}>
        <Minus className="size-3.5" aria-hidden="true" />
      </button>
      <output aria-live="polite" className="min-w-[46px] text-center font-mono text-[12px] font-extrabold tabular-nums text-ink">{zoom}%</output>
      <button type="button" onClick={() => { setFitMode("custom"); setZoom((value) => Math.min(MAX_ZOOM, value + 10)); }} className="preview-control" aria-label={t("zoomIn")}>
        <Plus className="size-3.5" aria-hidden="true" />
      </button>
      <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
      <button type="button" aria-pressed={fitMode === "width"} aria-label={t("fitWidth")} onClick={() => setFitMode("width")} className={cn("preview-control gap-1 px-2 text-[12px] font-bold", fitMode === "width" && "is-active")}>
        <MoveHorizontal className="size-3.5 sm:hidden" aria-hidden="true" />
        <span className="hidden sm:inline">{t("fitWidth")}</span>
      </button>
      <button type="button" aria-pressed={zoom === 100 && fitMode === "custom"} onClick={() => { setFitMode("custom"); setZoom(100); }} className={cn("preview-control px-2 text-[12px] font-bold", zoom === 100 && fitMode === "custom" && "is-active")}>100%</button>
      <button type="button" aria-pressed={fitMode === "page"} aria-label={t("fitPage")} onClick={() => setFitMode("page")} className={cn("preview-control gap-1 px-2 text-[12px] font-bold", fitMode === "page" && "is-active")}>
        <Scan className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">{t("fitPage")}</span>
      </button>
      <button type="button" onClick={onFullscreen} className="preview-control gap-1 px-2 text-[12px] font-bold" aria-label={fullscreen ? t("close") : t("fullscreen")}>
        {fullscreen ? <Minimize2 className="size-3.5" aria-hidden="true" /> : <Maximize2 className="size-3.5" aria-hidden="true" />}
        <span className="hidden sm:inline">{fullscreen ? t("close") : t("fullscreen")}</span>
      </button>
      </div>
      <div className="flex items-center gap-1">
      <span className="mx-0.5 hidden h-5 w-px shrink-0 bg-border sm:block" aria-hidden="true" />
      <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1} className="preview-control disabled:opacity-35" aria-label={t("previousPage")}>
        <ChevronLeft className="size-3.5" aria-hidden="true" />
      </button>
      <span className="shrink-0 whitespace-nowrap px-1 font-mono text-[12px] font-bold text-ink-soft">
        <span className="sm:hidden">{page} / {total}</span>
        <span className="hidden sm:inline">{t("pageOf", { current: page, total })}</span>
      </span>
      <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= total} className="preview-control disabled:opacity-35" aria-label={t("nextPage")}>
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </button>
      </div>
    </div>
  );

  return (
    <div className={cn("flex min-h-0 flex-col", fullscreen ? "h-full" : "")}> 
      {controls}
      <div
        ref={scrollRef}
        onScroll={(event) => {
          const element = event.currentTarget;
          const step = (SHEET_H + PAGE_GAP) * scale;
          const next = Math.max(1, Math.min(total, Math.round(element.scrollTop / Math.max(1, step)) + 1));
          if (next !== page) setPage(next);
        }}
        className={cn(
          "doc-preview-scroll overflow-auto bg-[color:var(--background-deep)] p-4",
          fullscreen || fill ? "min-h-0 flex-1" : "h-[min(70vh,780px)] min-h-[420px]",
        )}
        tabIndex={0}
      >
        <div
          className="mx-auto"
          style={{ width: SHEET_W * scale, height: (total * SHEET_H + (total - 1) * PAGE_GAP) * scale }}
        >
          <div className="flex flex-col" style={{ width: SHEET_W, gap: PAGE_GAP, transform: `scale(${scale})`, transformOrigin: "top left" }}>
            {pages.map((blocks, index) => (
              <div key={index} data-preview-page={index + 1} className="shrink-0">
                <DocumentPaper
                  blocks={blocks}
                  fields={pageFields[index]}
                  label={t("pageLabel", { current: index + 1, total })}
                  pristine={pristine}
                  className="shadow-paper"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});

export const DocumentPreview = forwardRef<DocumentPreviewHandle, Props>(function DocumentPreview(
  { model, doc, values, label, pristine, busy, copied, onDownload, onCopyText, onPrint, fill = false },
  ref,
) {
  const t = useTranslations("Preview");
  const tw = useTranslations("Workspace");
  const measureRef = useRef<HTMLDivElement | null>(null);
  const paneRef = useRef<DocumentPreviewHandle | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [pages, setPages] = useState<Page[]>(() => [model.blocks]);
  const [fullscreen, setFullscreen] = useState(false);
  const [measured, setMeasured] = useState(false);
  const pageFields = useMemo(
    () => pages.map((blocks) => fieldsForBlocks(blocks, doc, values)),
    [pages, doc, values],
  );

  useImperativeHandle(ref, () => ({
    revealField(name: string) {
      paneRef.current?.revealField(name);
    },
  }), []);

  useEffect(() => {
    const timer = window.setTimeout(() => setMeasured(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Розбиття на сторінки міряємо на прихованому аркуші того ж розміру.
  useEffect(() => {
    if (!measured) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      setPages(splitPages(model, measureRef.current));
    };
    measure();
    void document.fonts?.ready.then(measure);
    return () => { cancelled = true; };
  }, [model, measured]);

  useEffect(() => {
    if (!fullscreen) return;
    const previous = triggerRef.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 0);
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setFullscreen(false);
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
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
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [fullscreen]);

  function openFullscreen(event: React.MouseEvent<HTMLButtonElement>) {
    triggerRef.current = event.currentTarget;
    setFullscreen(true);
  }

  const actions = (compact = false) => (
    <div className={cn("flex flex-wrap items-center gap-1.5", compact && "justify-end")}> 
      <DocumentDownloadActions doc={doc} busy={busy} onDownload={onDownload} layout="inline" compact />
      <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 bg-card px-2 text-[12px]" onClick={onCopyText}>
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        {t("copyText")}
      </Button>
      <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 bg-card px-2 text-[12px]" onClick={onPrint}>
        <Printer className="size-3.5" aria-hidden="true" />
        {t("print")}
      </Button>
    </div>
  );

  return (
    <>
      <div className={cn("paper-panel overflow-hidden lg:sticky lg:top-[84px]", fill && "max-lg:flex max-lg:h-full max-lg:flex-col max-lg:rounded-none max-lg:border-0 max-lg:shadow-none")}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface/60 px-4 py-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-[13.5px] font-extrabold text-ink">
              <Eye className="size-4 text-[color:var(--cat)]" aria-hidden="true" />
              {tw("previewTitle")}
            </h2>
            <p className="mt-0.5 text-[12px] text-ink-muted">{t("liveHint")}</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 font-sans text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
            A4
          </span>
        </div>
        <PreviewPane ref={paneRef} pages={pages} pageFields={pageFields} pristine={pristine} fill={fill} onFullscreen={openFullscreen} />
      </div>

      {measured && (
        <div className="doc-measure" aria-hidden="true">
          <div ref={measureRef}>
            <DocumentPaper model={model} label="" />
          </div>
        </div>
      )}

      {fullscreen && createPortal(
        <div className="fixed inset-0 z-[120] bg-background/95 p-2 backdrop-blur-sm sm:p-4">
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={t("dialogTitle")} className="mx-auto flex h-full w-full max-w-[1500px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-lift">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border px-3 py-2.5">
              <div>
                <h2 className="text-[14px] font-extrabold text-ink">{t("dialogTitle")}</h2>
                <p className="text-[12px] text-ink-muted">{label}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {actions(true)}
                <Button ref={closeRef} type="button" variant="secondary" size="sm" className="h-8 gap-1.5 px-2 text-[12px]" onClick={() => setFullscreen(false)} aria-label={t("close")}>
                  <X className="size-3.5" aria-hidden="true" />
                  {t("close")}
                </Button>
              </div>
            </div>
            <div className="min-h-0 flex-1">
              <PreviewPane pages={pages} pageFields={pageFields} pristine={pristine} fullscreen onFullscreen={() => setFullscreen(false)} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
});
