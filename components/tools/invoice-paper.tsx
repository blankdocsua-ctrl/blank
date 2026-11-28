"use client";

import {
  INVOICE_LABELS,
  formatInvoiceAmount,
  invoiceTotals,
  lineAmount,
  parseNumber,
  type InvoiceData,
} from "@/lib/invoice";
import { amountInWordsCurrency } from "@/lib/words";

function displayDate(iso: string, language: "uk" | "en" | "pl"): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language === "uk" ? "uk-UA" : language === "en" ? "en-GB" : "pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function InvoicePaper({ invoice, language, label }: { invoice: InvoiceData; language: "uk" | "en" | "pl"; label: string }) {
  const labels = INVOICE_LABELS[language];
  const totals = invoiceTotals(invoice);
  const money = (value: number) => formatInvoiceAmount(value, invoice.currency);

  const party = (title: string, data: InvoiceData["seller"]) => (
    <div className="min-w-0">
      <p className="text-[0.62em] font-bold uppercase tracking-[0.12em]" style={{ color: invoice.accent }}>{title}</p>
      <p className="mt-[0.35em] break-words text-[0.9em] font-bold leading-snug">{data.name || "—"}</p>
      <p className="text-[0.78em] leading-[1.45]" style={{ color: "var(--doc-muted)" }}>{labels.code}: {data.code || "—"}</p>
      <p className="break-words text-[0.78em] leading-[1.45]" style={{ color: "var(--doc-muted)" }}>{data.address}</p>
      {data.iban && <p className="break-all text-[0.72em] leading-[1.45]" style={{ color: "var(--doc-muted)" }}>{labels.iban}: {data.iban}</p>}
      {data.bank && <p className="break-words text-[0.72em] leading-[1.45]" style={{ color: "var(--doc-muted)" }}>{data.bank}</p>}
    </div>
  );

  return (
    <div
      className="a4-paper invoice-paper"
      role="region"
      aria-label={label}
      lang={language}
      style={{
        fontFamily: invoice.template === "modern" ? '"PT Sans", "Segoe UI", Arial, sans-serif' : '"PT Serif", Georgia, "Times New Roman", serif',
        fontSize: "9.3pt",
        lineHeight: 1.35,
      }}
    >
      <div className="flex h-full flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[2.1em] font-bold leading-none tracking-[-0.02em]" style={{ color: invoice.accent }}>{labels.invoice}</p>
            <p className="mt-[0.5em] text-[0.92em]" style={{ color: "var(--doc-muted)" }}>№ {invoice.number || "—"} {labels.date} {displayDate(invoice.date, language)}</p>
            <p className="text-[0.82em]" style={{ color: "var(--doc-muted)" }}>{labels.dueDate}: {displayDate(invoice.dueDate, language)}</p>
          </div>
          <div className="max-w-[42%] text-right">
            <p className="text-[0.62em] font-bold uppercase tracking-[0.16em]" style={{ color: "var(--doc-muted)" }}>БЛАНК</p>
            <p className="mt-[0.4em] break-words text-[0.86em] font-bold">{invoice.seller.name}</p>
            <p className="break-all text-[0.68em]" style={{ color: "var(--doc-muted)" }}>{invoice.seller.iban}</p>
          </div>
        </div>

        <div className="mt-[1.2em] grid grid-cols-2 gap-5 border-y py-[0.9em]" style={{ borderColor: "#e4e8ee" }}>
          {party(labels.seller, invoice.seller)}
          {party(labels.buyer, invoice.buyer)}
        </div>

        <table className="mt-[1em] w-full table-fixed border-collapse text-left" style={{ fontSize: "0.76em" }}>
          <colgroup>
            <col style={{ width: "5%" }} />
            <col style={{ width: "43%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "16%" }} />
          </colgroup>
          <thead>
            <tr style={{ backgroundColor: invoice.accent, color: "#fff" }}>
              <th className="px-[0.4em] py-[0.5em] text-center font-bold">{labels.item}</th>
              <th className="px-[0.4em] py-[0.5em] font-bold">{labels.description}</th>
              <th className="px-[0.4em] py-[0.5em] text-center font-bold">{labels.unit}</th>
              <th className="px-[0.4em] py-[0.5em] text-right font-bold">{labels.quantity}</th>
              <th className="px-[0.4em] py-[0.5em] text-right font-bold">{labels.price}</th>
              <th className="px-[0.4em] py-[0.5em] text-right font-bold">{labels.amount}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, index) => (
              <tr key={item.id} style={{ backgroundColor: index % 2 ? "#f8fafc" : "transparent" }}>
                <td className="border-b px-[0.4em] py-[0.55em] text-center" style={{ borderColor: "#e8edf2", color: "var(--doc-muted)" }}>{index + 1}</td>
                <td className="break-words border-b px-[0.4em] py-[0.55em]" style={{ borderColor: "#e8edf2" }}>{item.name || "—"}</td>
                <td className="border-b px-[0.4em] py-[0.55em] text-center" style={{ borderColor: "#e8edf2", color: "var(--doc-muted)" }}>{item.unit}</td>
                <td className="border-b px-[0.4em] py-[0.55em] text-right" style={{ borderColor: "#e8edf2" }}>{item.quantity}</td>
                <td className="border-b px-[0.4em] py-[0.55em] text-right" style={{ borderColor: "#e8edf2" }}>{money(parseNumber(item.price))}</td>
                <td className="border-b px-[0.4em] py-[0.55em] text-right font-bold" style={{ borderColor: "#e8edf2" }}>{money(lineAmount(item))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-[0.8em] flex justify-end">
          <div className="w-[46%] space-y-[0.3em]">
            <div className="flex justify-between gap-3 text-[0.8em]" style={{ color: "var(--doc-muted)" }}><span>{labels.subtotal}</span><span>{money(totals.subtotal)}</span></div>
            {totals.discount > 0 && <div className="flex justify-between gap-3 text-[0.8em]" style={{ color: "var(--doc-muted)" }}><span>{labels.discount}</span><span>− {money(totals.discount)}</span></div>}
            {invoice.vatEnabled && <div className="flex justify-between gap-3 text-[0.8em]" style={{ color: "var(--doc-muted)" }}><span>{labels.vat} {invoice.vatRate}%</span><span>{money(totals.vat)}</span></div>}
            <div className="flex justify-between gap-3 border-t pt-[0.4em] text-[1.02em] font-bold" style={{ borderColor: "#cfd8e3" }}><span>{labels.total}</span><span style={{ color: invoice.accent }}>{money(totals.total)}</span></div>
          </div>
        </div>

        <div className="mt-[0.9em] space-y-[0.35em]">
          <p className="text-[0.76em]" style={{ color: "var(--doc-soft)" }}><span className="font-bold">{labels.inWords}:</span> {amountInWordsCurrency(totals.total, invoice.currency, language)}</p>
          {invoice.purpose && <p className="break-words text-[0.72em]" style={{ color: "var(--doc-muted)" }}><span className="font-bold">{labels.purpose}:</span> {invoice.purpose}</p>}
          <p className="text-[0.7em]" style={{ color: "var(--doc-muted)" }}>{invoice.vatEnabled ? `${labels.vatIncluded}: ${invoice.vatRate}%` : labels.paymentTerms}</p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-4 border-t pt-[0.8em] text-[0.72em]" style={{ borderColor: "#e4e8ee", color: "var(--doc-muted)" }}>
          <div>
            <p>{labels.provider}: {invoice.seller.name}</p>
            <p className="mt-[1.6em]">{labels.signature} ____________________</p>
          </div>
          <p className="text-[0.9em]" style={{ color: "#b8c2cf" }}>{labels.stamp}</p>
        </div>
      </div>
    </div>
  );
}
