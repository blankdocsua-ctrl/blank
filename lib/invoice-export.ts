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
import { ensurePdfFont, getPdfMake } from "@/lib/pdf-fonts";

type PdfNode = Record<string, unknown>;

function safeColor(value: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : "#0f766e";
}

function formatDate(iso: string, language: string): string {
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

function partyLines(party: InvoiceData["seller"], labels: (typeof INVOICE_LABELS)["uk"]): string[] {
  return [
    party.name,
    `${labels.code}: ${party.code}`,
    `${labels.address}: ${party.address}`,
    `${labels.iban}: ${party.iban}`,
    `${labels.bank}: ${party.bank}`,
  ].filter(Boolean);
}

export async function generateInvoicePdf(invoice: InvoiceData, language: "uk" | "en" | "pl"): Promise<Blob> {
  const labels = INVOICE_LABELS[language];
  const font = await ensurePdfFont(invoice.template === "modern" ? "sans" : "serif");
  const pdfMake = await getPdfMake();
  const accent = safeColor(invoice.accent);
  const totals = invoiceTotals(invoice);
  const size = 9.2;
  const money = (value: number) => formatInvoiceAmount(value, invoice.currency);

  const header: PdfNode = {
    columns: [
      {
        width: "*",
        stack: [
          { text: labels.invoice, fontSize: 21, bold: true, color: accent, characterSpacing: 0.6 },
          { text: `№ ${invoice.number || "____"} ${labels.date} ${formatDate(invoice.date, language)}`, fontSize: size, color: "#475569", margin: [0, 3, 0, 0] },
          ...(invoice.dueDate ? [{ text: `${labels.dueDate}: ${formatDate(invoice.dueDate, language)}`, fontSize: size, color: "#475569", margin: [0, 1, 0, 0] }] : []),
        ],
      },
      {
        width: "auto",
        stack: [
          { text: "БЛАНК", fontSize: 7.5, bold: true, color: "#64748b", alignment: "right", characterSpacing: 1.4 },
          { text: invoice.seller.name, fontSize: size * 0.9, bold: true, color: "#1b2432", alignment: "right", margin: [0, 2, 0, 0] },
          { text: invoice.seller.iban, fontSize: 7.6, color: "#64748b", alignment: "right" },
        ],
      },
    ],
    columnGap: 18,
    margin: [0, 0, 0, 12],
  };

  const parties: PdfNode = {
    columns: [
      {
        width: "*",
        stack: [
          { text: labels.seller.toUpperCase(), fontSize: 7.6, bold: true, color: accent, characterSpacing: 0.8, margin: [0, 0, 0, 3] },
          ...partyLines(invoice.seller, labels).map((line, index) => ({
            text: line,
            fontSize: size,
            bold: index === 0,
            color: index === 0 ? "#1b2432" : "#475569",
            margin: [0, 0, 0, 1],
          })),
        ],
      },
      {
        width: "*",
        stack: [
          { text: labels.buyer.toUpperCase(), fontSize: 7.6, bold: true, color: accent, characterSpacing: 0.8, margin: [0, 0, 0, 3] },
          ...partyLines(invoice.buyer, labels).map((line, index) => ({
            text: line,
            fontSize: size,
            bold: index === 0,
            color: index === 0 ? "#1b2432" : "#475569",
            margin: [0, 0, 0, 1],
          })),
        ],
      },
    ],
    columnGap: 18,
    margin: [0, 0, 0, 12],
  };

  const table: PdfNode = {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: ["auto", "*", "auto", "auto", "auto", "auto"],
      body: [
        [
          { text: labels.item, bold: true, color: "#ffffff", fillColor: accent, fontSize: size * 0.88, alignment: "center" },
          { text: labels.description, bold: true, color: "#ffffff", fillColor: accent, fontSize: size * 0.88 },
          { text: labels.unit, bold: true, color: "#ffffff", fillColor: accent, fontSize: size * 0.88, alignment: "center" },
          { text: labels.quantity, bold: true, color: "#ffffff", fillColor: accent, fontSize: size * 0.88, alignment: "right" },
          { text: labels.price, bold: true, color: "#ffffff", fillColor: accent, fontSize: size * 0.88, alignment: "right" },
          { text: labels.amount, bold: true, color: "#ffffff", fillColor: accent, fontSize: size * 0.88, alignment: "right" },
        ],
        ...invoice.items.map((item, index) => [
          { text: String(index + 1), fontSize: size, alignment: "center", color: "#475569" },
          { text: item.name || "—", fontSize: size, alignment: "left" },
          { text: item.unit, fontSize: size, alignment: "center", color: "#475569" },
          { text: item.quantity, fontSize: size, alignment: "right" },
          { text: money(parseNumber(item.price)), fontSize: size, alignment: "right" },
          { text: money(lineAmount(item)), fontSize: size, alignment: "right", bold: true },
        ]),
      ],
    },
    layout: {
      hLineColor: () => "#dbe2ea",
      vLineColor: () => "#e8edf2",
      hLineWidth: (index: number) => (index === 1 ? 0.8 : 0.4),
      vLineWidth: () => 0,
      paddingLeft: () => 5,
      paddingRight: () => 5,
      paddingTop: () => 4,
      paddingBottom: () => 4,
      fillColor: (row: number) => (row > 0 && row % 2 === 0 ? "#f8fafc" : null),
    },
    margin: [0, 0, 0, 7],
  };

  const totalRows: PdfNode[] = [];
  const totalRow = (label: string, value: string, strong = false) => ({
    columns: [
      { text: label, fontSize: strong ? size * 1.08 : size, bold: strong, color: strong ? "#1b2432" : "#475569" },
      { text: value, fontSize: strong ? size * 1.08 : size, bold: strong, color: strong ? accent : "#1b2432", alignment: "right" },
    ],
    columnGap: 12,
    margin: [0, strong ? 4 : 1, 0, 0],
  });
  totalRows.push(totalRow(labels.subtotal, money(totals.subtotal)));
  if (totals.discount > 0) totalRows.push(totalRow(labels.discount, `− ${money(totals.discount)}`));
  if (invoice.vatEnabled) totalRows.push(totalRow(`${labels.vat} ${invoice.vatRate}%`, money(totals.vat)));
  totalRows.push(totalRow(labels.total, money(totals.total), true));

  const totalsBlock: PdfNode = {
    columns: [
      { width: "*", text: "" },
      {
        width: 210,
        stack: totalRows,
      },
    ],
    margin: [0, 0, 0, 8],
  };

  const blocks: PdfNode[] = [
    header,
    parties,
    ...(invoice.items.length <= 11
      ? [{ unbreakable: true, stack: [table, totalsBlock] }]
      : [table, { unbreakable: true, stack: [totalsBlock] }]),
    {
      stack: [
        { text: `${labels.inWords}: ${amountInWordsCurrency(totals.total, invoice.currency, language)}`, fontSize: size * 0.94, color: "#334155", margin: [0, 0, 0, 5] },
        ...(invoice.purpose ? [{ text: `${labels.purpose}: ${invoice.purpose}`, fontSize: size * 0.9, color: "#475569", margin: [0, 0, 0, 5] }] : []),
        { text: invoice.vatEnabled ? `${labels.vatIncluded}: ${invoice.vatRate}%` : labels.paymentTerms, fontSize: size * 0.86, color: "#64748b" },
      ],
      margin: [0, 0, 0, 14],
    },
    {
      unbreakable: true,
      columns: [
        {
          width: "*",
          stack: [
            { text: `${labels.provider}: ${invoice.seller.name}`, fontSize: size * 0.9, color: "#334155" },
            { text: labels.signature, fontSize: size * 0.82, color: "#64748b", margin: [0, 16, 0, 0] },
            { canvas: [{ type: "line", x1: 0, y1: 0, x2: 150, y2: 0, lineWidth: 0.5, lineColor: "#94a3b8" }], margin: [0, 2, 0, 0] },
          ],
        },
        {
          width: 110,
          stack: [
            { text: labels.stamp, fontSize: size * 0.82, color: "#94a3b8", alignment: "center", margin: [0, 6, 0, 0] },
            { canvas: [{ type: "ellipse", x: 0, y: 0, r1: 26, r2: 26, lineColor: "#cbd5e1", lineWidth: 0.6 }], margin: [29, 2, 0, 0] },
          ],
        },
      ],
      columnGap: 16,
    },
  ];

  const margin = 18 * 2.83465;
  const definition: Record<string, unknown> = {
    pageSize: "A4",
    pageMargins: [margin, margin, margin, margin],
    defaultStyle: { font, fontSize: size, color: "#1b2432", lineHeight: 1.3 },
    info: {
      title: `${labels.invoice} № ${invoice.number}`,
      author: invoice.seller.name,
      subject: invoice.purpose,
      creator: "Бланк",
      producer: "Бланк",
    },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        { text: labels.note, fontSize: 7, color: "#94a3b8", margin: [margin, 0, 0, 0] },
        { text: `${currentPage} / ${pageCount}`, fontSize: 7, color: "#94a3b8", alignment: "right", margin: [0, 0, margin, 0] },
      ],
    }),
    content: blocks,
  };
  return pdfMake.createPdf(definition).getBlob();
}

export async function generateInvoiceDocx(invoice: InvoiceData, language: "uk" | "en" | "pl"): Promise<Blob> {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Packer,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
    convertMillimetersToTwip,
  } = await import("docx");
  const labels = INVOICE_LABELS[language];
  const totals = invoiceTotals(invoice);
  const accent = safeColor(invoice.accent).replace("#", "");
  const font = invoice.template === "modern" ? "Arial" : "Times New Roman";
  const size = 19;
  const money = (value: number) => formatInvoiceAmount(value, invoice.currency);

  const children: InstanceType<typeof Paragraph | typeof Table>[] = [];
  children.push(
    new Paragraph({
      spacing: { after: 40 },
      children: [new TextRun({ text: labels.invoice, bold: true, size: 40, color: accent, font })],
    }),
    new Paragraph({
      spacing: { after: 10 },
      children: [new TextRun({ text: `№ ${invoice.number} ${labels.date} ${formatDate(invoice.date, language)}`, size: 20, color: "475569", font })],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [new TextRun({ text: `${labels.dueDate}: ${formatDate(invoice.dueDate, language)}`, size: 20, color: "475569", font })],
    }),
  );

  const partyCell = (title: string, lines: string[]) =>
    new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
      children: [
        new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 15, color: accent, font, characterSpacing: 10 })] }),
        ...lines.map((line, index) => new Paragraph({ spacing: { after: 10 }, children: [new TextRun({ text: line, bold: index === 0, size, color: index === 0 ? "1B2432" : "475569", font })] })),
      ],
    });
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
      rows: [new TableRow({ children: [partyCell(labels.seller, partyLines(invoice.seller, labels)), partyCell(labels.buyer, partyLines(invoice.buyer, labels))] })],
    }),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
  );

  const border = { style: BorderStyle.SINGLE, size: 2, color: "D8E0E8" };
  const cell = (text: string, options: { bold?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; fill?: string; color?: string; width?: number } = {}) =>
    new TableCell({
      width: options.width ? { size: options.width, type: WidthType.PERCENTAGE } : undefined,
      shading: options.fill ? { type: ShadingType.CLEAR, fill: options.fill, color: "auto" } : undefined,
      margins: { top: 50, bottom: 50, left: 80, right: 80 },
      children: [new Paragraph({ alignment: options.align ?? AlignmentType.LEFT, children: [new TextRun({ text, bold: options.bold, size, color: options.color ?? "1B2432", font })] })],
    });
  const headerCell = (text: string, width: number, align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT) => cell(text, { bold: true, color: "FFFFFF", fill: accent, width, align });
  const rows = [
    new TableRow({
      tableHeader: true,
      children: [
        headerCell(labels.item, 6, AlignmentType.CENTER),
        headerCell(labels.description, 46),
        headerCell(labels.unit, 10, AlignmentType.CENTER),
        headerCell(labels.quantity, 10, AlignmentType.RIGHT),
        headerCell(labels.price, 14, AlignmentType.RIGHT),
        headerCell(labels.amount, 14, AlignmentType.RIGHT),
      ],
    }),
    ...invoice.items.map((item, index) =>
      new TableRow({
        cantSplit: true,
        children: [
          cell(String(index + 1), { align: AlignmentType.CENTER, width: 6, color: "475569" }),
          cell(item.name || "—", { width: 46 }),
          cell(item.unit, { width: 10, align: AlignmentType.CENTER, color: "475569" }),
          cell(item.quantity, { width: 10, align: AlignmentType.RIGHT }),
          cell(money(parseNumber(item.price)), { width: 14, align: AlignmentType.RIGHT }),
          cell(money(lineAmount(item)), { width: 14, align: AlignmentType.RIGHT, bold: true }),
        ],
      }),
    ),
  ];
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: { top: border, bottom: border, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideHorizontal: border, insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
      rows,
    }),
  );

  const totalRow = (label: string, value: string, strong = false) =>
    new TableRow({
      cantSplit: true,
      children: [
        new TableCell({
          columnSpan: 4,
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [new TextRun({ text: label, bold: strong, size: strong ? 22 : 19, color: strong ? "1B2432" : "475569", font })] })],
        }),
        new TableCell({
          columnSpan: 2,
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 30, after: 30 }, children: [new TextRun({ text: value, bold: strong, size: strong ? 22 : 19, color: strong ? accent : "1B2432", font })] })],
        }),
      ],
    });
  const totalRows = [totalRow(labels.subtotal, money(totals.subtotal))];
  if (totals.discount > 0) totalRows.push(totalRow(labels.discount, `− ${money(totals.discount)}`));
  if (invoice.vatEnabled) totalRows.push(totalRow(`${labels.vat} ${invoice.vatRate}%`, money(totals.vat)));
  totalRows.push(totalRow(labels.total, money(totals.total), true));
  children.push(
    new Table({
      width: { size: 55, type: WidthType.PERCENTAGE },
      alignment: AlignmentType.RIGHT,
      borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
      rows: totalRows,
    }),
  );

  children.push(
    new Paragraph({ spacing: { before: 140, after: 60 }, children: [new TextRun({ text: `${labels.inWords}: ${amountInWordsCurrency(totals.total, invoice.currency, language)}`, size: 18, color: "334155", font })] }),
    ...(invoice.purpose ? [new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: `${labels.purpose}: ${invoice.purpose}`, size: 18, color: "475569", font })] })] : []),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: invoice.vatEnabled ? `${labels.vatIncluded}: ${invoice.vatRate}%` : labels.paymentTerms, size: 17, color: "64748b", font })] }),
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: `${labels.provider}: ${invoice.seller.name}`, size: 18, color: "334155", font })] }),
    new Paragraph({ spacing: { before: 280 }, children: [new TextRun({ text: `${labels.signature} ______________________`, size: 18, color: "64748b", font })] }),
  );

  const margin = convertMillimetersToTwip(18);
  const document = new Document({
    creator: "Бланк",
    title: `${labels.invoice} № ${invoice.number}`,
    description: "Рахунок створено на сайті Бланк",
    sections: [
      {
        properties: {
          page: {
            size: { width: convertMillimetersToTwip(210), height: convertMillimetersToTwip(297) },
            margin: { top: margin, right: margin, bottom: margin, left: margin },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(document);
}
