"use client";

import "./invoice-fonts.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileDown,
  FileText,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { BuilderShell } from "@/components/tools/builder-shell";
import { InvoicePaper } from "@/components/tools/invoice-paper";
import { ToolField, ToolRange, ToolSwitch, useCopyFeedback } from "@/components/tools/tool-ui";
import { UndoToast } from "@/components/undo-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { downloadBlob } from "@/lib/download";
import { getDraft, removeDraft, saveDraft } from "@/lib/drafts";
import { checkIban, formatIban } from "@/lib/finance-utils";
import {
  emptyInvoice,
  exampleInvoice,
  formatInvoiceAmount,
  invoicePlainText,
  invoiceTotals,
  lineAmount,
  normalizeInvoice,
  type InvoiceData,
  type InvoiceParty,
} from "@/lib/invoice";
import { generateInvoiceDocx, generateInvoicePdf } from "@/lib/invoice-export";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

const INVOICE_REVISION = "2026-11-12";
const INVOICE_TOOL = getTool("invoice") ?? { slug: "invoice", category: "finance" as const, icon: "receipt-text" as const };

type SaveState = "idle" | "saving" | "saved";

function NativeSelect({
  id,
  value,
  onChange,
  children,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full appearance-none rounded-md border border-input bg-card px-3 pr-8 text-[12px] font-bold text-ink outline-none transition-colors focus:border-ring focus:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-muted"><span className="size-1.5 rounded-full bg-[color:var(--tool-accent)]" aria-hidden="true" />{children}</h3>;
}

export function InvoiceTool() {
  const t = useTranslations("Invoice");
  const tt = useTranslations("Tools");
  const locale = useLocale();
  const language: "uk" | "en" | "pl" = locale === "en" || locale === "pl" ? locale : "uk";
  const [invoice, setInvoice] = useState<InvoiceData>(() => exampleInvoice(language));
  const [hydrated, setHydrated] = useState(false);
  const [status, setStatus] = useState<SaveState>("idle");
  const [busy, setBusy] = useState<"pdf" | "docx" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [undo, setUndo] = useState<{ message: string; restore: () => void } | null>(null);
  const { copied, copy } = useCopyFeedback();
  const closeUndo = useCallback(() => setUndo(null), []);
  const idCounter = useRef(0);

  const update = useCallback((change: (current: InvoiceData) => InvoiceData) => {
    setInvoice((current) => change(current));
    setStatus("saving");
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const record = getDraft("invoice");
      if (record) {
        setInvoice(normalizeInvoice(record.data, language));
        setStatus("saved");
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [language]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      saveDraft({
        id: "invoice",
        kind: "invoice",
        title: t("draftTitle", { number: invoice.number.trim() || t("untitled") }),
        data: invoice,
      });
      setStatus("saved");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [hydrated, invoice, t]);

  const totals = invoiceTotals(invoice);
  const sellerIban = checkIban(invoice.seller.iban);
  const buyerIban = invoice.buyer.iban ? checkIban(invoice.buyer.iban) : null;
  const sellerIbanMessage = sellerIban.issue === "empty" ? "" : sellerIban.ok ? "" : t(`ibanIssues.${sellerIban.issue}`);
  const buyerIbanMessage = buyerIban && !buyerIban.ok ? t(`ibanIssues.${buyerIban.issue}`) : "";
  const statusText = status === "saving" ? t("saving") : status === "saved" ? t("saved") : t("localOnly");

  function updateParty(side: "seller" | "buyer", key: keyof InvoiceParty, value: string) {
    update((current) => ({ ...current, [side]: { ...current[side], [key]: value } }));
  }

  function updateItem(index: number, key: "name" | "unit" | "quantity" | "price", value: string) {
    update((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)),
    }));
  }

  function addItem() {
    idCounter.current += 1;
    update((current) => ({
      ...current,
      items: [...current.items, { id: `item-${Date.now()}-${idCounter.current}`, name: "", unit: t("units.service"), quantity: "1", price: "" }],
    }));
  }

  function deleteItem(id: string) {
    const index = invoice.items.findIndex((item) => item.id === id);
    if (index < 0) return;
    const removed = invoice.items[index];
    update((current) => ({ ...current, items: current.items.filter((item) => item.id !== id) }));
    setUndo({
      message: t("deleted"),
      restore: () => {
        setInvoice((current) => ({ ...current, items: [...current.items.slice(0, index), removed, ...current.items.slice(index)] }));
        setStatus("saving");
      },
    });
  }

  function moveItemAt(from: number, to: number) {
    if (to < 0 || to >= invoice.items.length || from === to) return;
    update((current) => {
      const next = [...current.items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...current, items: next };
    });
  }

  function validate(): boolean {
    if (!invoice.seller.name.trim() || !invoice.seller.code.trim() || !invoice.seller.iban.trim()) {
      setError(t("validation.seller"));
      return false;
    }
    if (!sellerIban.ok) {
      setError(t("validation.iban"));
      return false;
    }
    if (buyerIban && !buyerIban.ok) {
      setError(t("validation.buyerIban"));
      return false;
    }
    if (!invoice.buyer.name.trim()) {
      setError(t("validation.buyer"));
      return false;
    }
    if (!invoice.items.some((item) => item.name.trim())) {
      setError(t("validation.items"));
      return false;
    }
    setError(null);
    return true;
  }

  async function exportPdf() {
    if (!validate()) return;
    setBusy("pdf");
    try {
      const blob = await generateInvoicePdf(invoice, language);
      downloadBlob(blob, `invoice-${invoice.number.replace(/[^a-zA-Z0-9._-]+/g, "-") || "blank"}.pdf`);
    } catch {
      setError(tt("common.exportError"));
    } finally {
      setBusy(null);
    }
  }

  async function exportDocx() {
    if (!validate()) return;
    setBusy("docx");
    try {
      const blob = await generateInvoiceDocx(invoice, language);
      downloadBlob(blob, `invoice-${invoice.number.replace(/[^a-zA-Z0-9._-]+/g, "-") || "blank"}.docx`);
    } catch {
      setError(tt("common.exportError"));
    } finally {
      setBusy(null);
    }
  }

  function resetAll() {
    setInvoice(emptyInvoice(language));
    setStatus("saving");
    removeDraft("invoice");
    setConfirmReset(false);
  }

  function renderParty(side: "seller" | "buyer") {
    const party = invoice[side];
    const iban = side === "seller" ? sellerIban : buyerIban;
    const ibanMessage = side === "seller" ? sellerIbanMessage : buyerIbanMessage;
    return (
      <div className="space-y-2 rounded-md border border-border bg-surface/30 p-2.5">
        <p className="text-[10px] font-extrabold text-ink">{t(side === "seller" ? "sellerTitle" : "buyerTitle")}</p>
        <NativeSelect id={`invoice-${side}-kind`} value={party.kind} onChange={(value) => update((current) => ({ ...current, [side]: { ...current[side], kind: value as InvoiceParty["kind"] } }))}>
          <option value="fop">{t("kinds.fop")}</option>
          <option value="tov">{t("kinds.tov")}</option>
        </NativeSelect>
        <Input aria-label={t("fields.name")} placeholder={t("fields.name")} value={party.name} onChange={(event) => updateParty(side, "name", event.target.value)} />
        <Input aria-label={t("fields.code")} placeholder={t("fields.code")} inputMode="numeric" value={party.code} onChange={(event) => updateParty(side, "code", event.target.value)} />
        <Input aria-label={t("fields.address")} placeholder={t("fields.address")} value={party.address} onChange={(event) => updateParty(side, "address", event.target.value)} />
        <div>
          <Input
            aria-label={t("fields.iban")}
            placeholder="UA00 0000 0000 0000 0000 0000 0000 0"
            value={party.iban}
            onChange={(event) => updateParty(side, "iban", event.target.value)}
            onBlur={() => {
              if (party.iban && iban?.ok) updateParty(side, "iban", formatIban(party.iban));
            }}
            aria-invalid={Boolean(ibanMessage)}
            aria-describedby={ibanMessage ? `invoice-${side}-iban-error` : undefined}
            className={cn(ibanMessage && "border-destructive focus-visible:border-destructive")}
          />
          {ibanMessage && <p id={`invoice-${side}-iban-error`} className="mt-1 flex items-start gap-1 text-[10px] font-bold text-destructive"><TriangleAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" />{ibanMessage}</p>}
          {iban?.ok && !ibanMessage && <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[color:var(--success)]"><CheckCircle2 className="size-3" aria-hidden="true" />{t("ibanValid")} · {iban.formatted}</p>}
        </div>
        <Input aria-label={t("fields.bank")} placeholder={t("fields.bank")} value={party.bank} onChange={(event) => updateParty(side, "bank", event.target.value)} />
      </div>
    );
  }

  const controls = (
    <div className="space-y-5">
      <div className="space-y-2">
        <SectionTitle>{t("requisites")}</SectionTitle>
        {renderParty("seller")}
        {renderParty("buyer")}
      </div>

      <div className="space-y-3">
        <SectionTitle>{t("details")}</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <ToolField label={t("fields.number")} htmlFor="invoice-number"><Input id="invoice-number" value={invoice.number} onChange={(event) => update((current) => ({ ...current, number: event.target.value }))} /></ToolField>
          <ToolField label={t("fields.date")} htmlFor="invoice-date"><Input id="invoice-date" type="date" value={invoice.date} onChange={(event) => update((current) => ({ ...current, date: event.target.value }))} /></ToolField>
        </div>
        <ToolField label={t("fields.dueDate")} htmlFor="invoice-due"><Input id="invoice-due" type="date" value={invoice.dueDate} onChange={(event) => update((current) => ({ ...current, dueDate: event.target.value }))} /></ToolField>
        <ToolField label={t("fields.purpose")} htmlFor="invoice-purpose"><Textarea id="invoice-purpose" rows={2} value={invoice.purpose} onChange={(event) => update((current) => ({ ...current, purpose: event.target.value }))} /></ToolField>
      </div>

      <div className="space-y-3">
        <SectionTitle>{t("design")}</SectionTitle>
        <ToolField label={t("template")} htmlFor="invoice-template">
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t("template")}>
            {(["classic", "modern"] as const).map((value) => (
              <button key={value} type="button" role="radio" aria-checked={invoice.template === value} onClick={() => update((current) => ({ ...current, template: value }))} className={cn("rounded-md border px-2 py-2 text-[10px] font-extrabold transition-colors", invoice.template === value ? "border-[color:var(--tool-accent)] bg-[color:var(--tool-soft)] text-[color:var(--tool-accent)]" : "border-border bg-card text-ink-soft hover:border-[color:var(--tool-border)]")}>
                {t(`templates.${value}`)}
              </button>
            ))}
          </div>
        </ToolField>
        <ToolField label={t("accent")} htmlFor="invoice-accent">
          <div className="flex items-center gap-2">
            <input id="invoice-accent" type="color" value={invoice.accent} onChange={(event) => update((current) => ({ ...current, accent: event.target.value }))} className="h-9 w-12 cursor-pointer rounded-md border border-input bg-card p-1" aria-label={t("accent")} />
            <div className="flex flex-wrap gap-1.5">
              {["#0f766e", "#1d4ed8", "#9a5b13", "#a21b3f", "#6d28d9", "#0b1b33"].map((color) => (
                <button key={color} type="button" aria-label={color} aria-pressed={invoice.accent === color} onClick={() => update((current) => ({ ...current, accent: color }))} className={cn("size-6 rounded-full border-2 transition-[border-color,box-shadow] hover:shadow-[0_0_0_2px_var(--secondary)]", invoice.accent === color ? "border-ink" : "border-card")} style={{ backgroundColor: color }} />
              ))}
            </div>
          </div>
        </ToolField>
        <ToolField label={t("currency")} htmlFor="invoice-currency">
          <NativeSelect id="invoice-currency" value={invoice.currency} onChange={(value) => update((current) => ({ ...current, currency: value as InvoiceData["currency"] }))}>
            <option value="UAH">UAH · ₴</option>
            <option value="USD">USD · $</option>
            <option value="EUR">EUR · €</option>
          </NativeSelect>
        </ToolField>
      </div>

      <div className="space-y-3">
        <SectionTitle>{t("taxes")}</SectionTitle>
        <ToolSwitch checked={invoice.vatEnabled} onChange={(value) => update((current) => ({ ...current, vatEnabled: value }))} label={t("vatToggle")} />
        {invoice.vatEnabled && <ToolRange id="invoice-vat" label={t("vatRate")} min={0} max={30} step={1} value={invoice.vatRate} display={`${invoice.vatRate}%`} onChange={(value) => update((current) => ({ ...current, vatRate: value }))} />}
        <ToolField label={t("discountType")} htmlFor="invoice-discount-type">
          <NativeSelect id="invoice-discount-type" value={invoice.discountType} onChange={(value) => update((current) => ({ ...current, discountType: value as InvoiceData["discountType"] }))}>
            <option value="percent">{t("discountPercent")}</option>
            <option value="amount">{t("discountAmount")}</option>
          </NativeSelect>
        </ToolField>
        <ToolField label={invoice.discountType === "percent" ? t("discountValuePercent") : t("discountValueAmount")} htmlFor="invoice-discount">
          <Input id="invoice-discount" inputMode="decimal" value={invoice.discountValue} onChange={(event) => update((current) => ({ ...current, discountValue: event.target.value }))} />
        </ToolField>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>{t("items")}</SectionTitle>
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-[10px]" onClick={addItem}><Plus className="size-3" aria-hidden="true" />{t("addItem")}</Button>
        </div>
        <p className="text-[10px] leading-4 text-ink-muted">{t("itemsHint")}</p>
        {invoice.items.map((item, index) => (
          <div
            key={item.id}
            className="space-y-2 rounded-md border border-border bg-surface/40 p-2.5"
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData("text/plain", String(index));
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }}
            onDrop={(event) => {
              event.preventDefault();
              const from = Number(event.dataTransfer.getData("text/plain"));
              if (Number.isInteger(from)) moveItemAt(from, index);
            }}
          >
            <div className="flex items-center gap-1">
              <GripVertical className="size-3.5 cursor-grab text-ink-muted" aria-hidden="true" />
              <span className="flex-1 text-[10px] font-extrabold text-ink-muted">{t("itemNumber", { number: index + 1 })}</span>
              <button type="button" aria-label={t("moveUp")} disabled={index === 0} onClick={() => moveItemAt(index, index - 1)} className="grid size-6 place-items-center rounded text-ink-muted hover:bg-secondary disabled:opacity-30"><ArrowUp className="size-3" aria-hidden="true" /></button>
              <button type="button" aria-label={t("moveDown")} disabled={index === invoice.items.length - 1} onClick={() => moveItemAt(index, index + 1)} className="grid size-6 place-items-center rounded text-ink-muted hover:bg-secondary disabled:opacity-30"><ArrowDown className="size-3" aria-hidden="true" /></button>
              <button type="button" onClick={() => deleteItem(item.id)} aria-label={t("delete")} className="grid size-6 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button>
            </div>
            <Input aria-label={t("fields.itemName")} placeholder={t("fields.itemName")} value={item.name} onChange={(event) => updateItem(index, "name", event.target.value)} />
            <div className="grid grid-cols-[1fr_70px] gap-1.5">
              <Input aria-label={t("fields.unit")} placeholder={t("fields.unit")} value={item.unit} onChange={(event) => updateItem(index, "unit", event.target.value)} />
              <Input aria-label={t("fields.quantity")} placeholder={t("fields.quantity")} inputMode="decimal" value={item.quantity} onChange={(event) => updateItem(index, "quantity", event.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <Input aria-label={t("fields.price")} placeholder={t("fields.price")} inputMode="decimal" value={item.price} onChange={(event) => updateItem(index, "price", event.target.value)} />
              <div className="flex h-9 items-center justify-end rounded-md border border-border bg-secondary/60 px-2 text-[11px] font-bold tabular-nums" aria-label={`${t("amount")}: ${formatInvoiceAmount(lineAmount(item), invoice.currency)}`}>
                {formatInvoiceAmount(lineAmount(item), invoice.currency)}
              </div>
            </div>
          </div>
        ))}
        <div className="rounded-md border border-[color:var(--tool-border)] bg-[color:var(--tool-soft)] p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold"><span>{t("total")}</span><span className="tabular-nums" style={{ color: "var(--tool-accent)" }}>{formatInvoiceAmount(totals.total, invoice.currency)}</span></div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-ink-muted"><span>{t("subtotal")}</span><span className="tabular-nums">{formatInvoiceAmount(totals.subtotal, invoice.currency)}</span></div>
          {totals.discount > 0 && <div className="flex items-center justify-between gap-2 text-[10px] text-ink-muted"><span>{t("discount")}</span><span className="tabular-nums">− {formatInvoiceAmount(totals.discount, invoice.currency)}</span></div>}
          {invoice.vatEnabled && <div className="flex items-center justify-between gap-2 text-[10px] text-ink-muted"><span>{t("vat")} {invoice.vatRate}%</span><span className="tabular-nums">{formatInvoiceAmount(totals.vat, invoice.currency)}</span></div>}
        </div>
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        {confirmReset ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
            <p className="text-[11px] font-bold text-destructive">{t("resetConfirm")}</p>
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" variant="destructive" className="h-8" onClick={resetAll}>{t("resetYes")}</Button>
              <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => setConfirmReset(false)}>{t("cancel")}</Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="sm" variant="outline" className="h-9 w-full gap-1.5" onClick={() => setConfirmReset(true)}><RotateCcw className="size-3.5" aria-hidden="true" />{t("reset")}</Button>
        )}
        <Button type="button" size="sm" variant="outline" className="h-9 w-full gap-1.5" onClick={() => { setInvoice(exampleInvoice(language)); setStatus("saving"); }}>
          <Sparkles className="size-3.5" aria-hidden="true" />
          {t("fillExample")}
        </Button>
        <p className="text-[10px] leading-4 text-ink-muted">{t("localHint")}</p>
      </div>
    </div>
  );

  const date = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${INVOICE_REVISION}T12:00:00Z`));

  return (
    <>
      <BuilderShell
        tool={INVOICE_TOOL}
        tabs={<div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] font-bold text-ink-soft">{t("subtitle")}</p><p className={cn("flex items-center gap-1.5 text-[10px] font-bold", status === "saved" ? "text-[color:var(--success)]" : "text-ink-muted")} aria-live="polite">{status === "saving" ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : <Check className="size-3" strokeWidth={3} aria-hidden="true" />}{statusText}</p></div>}
        controls={controls}
        result={
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-card p-3 shadow-soft">
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" className="h-9 gap-1.5" onClick={() => void exportPdf()} disabled={busy !== null}>{busy === "pdf" ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <FileDown className="size-3.5" aria-hidden="true" />}{t("downloadPdf")}</Button>
                <Button type="button" size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => void exportDocx()} disabled={busy !== null}>{busy === "docx" ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <FileText className="size-3.5" aria-hidden="true" />}{t("downloadDocx")}</Button>
                <Button type="button" size="sm" variant="ghost" className="h-9 gap-1.5" onClick={() => void copy(invoicePlainText(invoice, language))}>{copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}{tt("common.copyText")}</Button>
              </div>
              <p className="mt-2 text-[9.5px] font-bold text-ink-muted">{tt("common.exportMeta", { size: 35, date })}</p>
              {error && <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-md bg-destructive/5 px-2 py-1.5 text-[10px] font-bold text-destructive"><TriangleAlert className="mt-0.5 size-3 shrink-0" aria-hidden="true" />{error}</p>}
            </div>
            <div className="mx-auto max-w-[460px]">
              <InvoicePaper invoice={invoice} language={language} label={t("preview")} />
            </div>
            <p className="text-center text-[10px] text-ink-muted">{t("previewHint")}</p>
          </div>
        }
      />
      {undo && <UndoToast message={undo.message} actionLabel={t("undo")} onAction={() => { undo.restore(); setUndo(null); }} onClose={closeUndo} />}
    </>
  );
}
