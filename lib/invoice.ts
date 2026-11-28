export type InvoiceCurrency = "UAH" | "USD" | "EUR";
export type InvoiceTemplate = "classic" | "modern";
export type InvoicePartyKind = "fop" | "tov";

export type InvoiceParty = {
  kind: InvoicePartyKind;
  name: string;
  code: string;
  address: string;
  iban: string;
  bank: string;
};

export type InvoiceItem = {
  id: string;
  name: string;
  unit: string;
  quantity: string;
  price: string;
};

export type InvoiceData = {
  template: InvoiceTemplate;
  accent: string;
  currency: InvoiceCurrency;
  seller: InvoiceParty;
  buyer: InvoiceParty;
  number: string;
  date: string;
  dueDate: string;
  purpose: string;
  items: InvoiceItem[];
  vatEnabled: boolean;
  vatRate: number;
  discountType: "percent" | "amount";
  discountValue: string;
};

export type InvoiceLabels = {
  invoice: string;
  invoiceShort: string;
  seller: string;
  buyer: string;
  provider: string;
  customer: string;
  code: string;
  address: string;
  iban: string;
  bank: string;
  number: string;
  date: string;
  dueDate: string;
  purpose: string;
  item: string;
  description: string;
  unit: string;
  quantity: string;
  price: string;
  amount: string;
  subtotal: string;
  discount: string;
  vat: string;
  total: string;
  inWords: string;
  signature: string;
  stamp: string;
  paymentTerms: string;
  note: string;
  currency: string;
  vatIncluded: string;
};

export const INVOICE_LABELS: Record<"uk" | "en" | "pl", InvoiceLabels> = {
  uk: {
    invoice: "РАХУНОК-ФАКТУРА",
    invoiceShort: "Рахунок",
    seller: "Продавець",
    buyer: "Покупець",
    provider: "Постачальник",
    customer: "Замовник",
    code: "ЄДРПОУ/РНОКПП",
    address: "Адреса",
    iban: "IBAN",
    bank: "Банк",
    number: "Рахунок №",
    date: "від",
    dueDate: "Сплатити до",
    purpose: "Призначення платежу",
    item: "№",
    description: "Найменування",
    unit: "Од.",
    quantity: "К-сть",
    price: "Ціна",
    amount: "Сума",
    subtotal: "Сума без знижки",
    discount: "Знижка",
    vat: "ПДВ",
    total: "Всього до сплати",
    inWords: "Сума прописом",
    signature: "Підпис",
    stamp: "Печатка",
    paymentTerms: "Оплата протягом 14 днів з дати виставлення.",
    note: "Рахунок не є податковою накладною.",
    currency: "грн",
    vatIncluded: "ПДВ",
  },
  en: {
    invoice: "INVOICE",
    invoiceShort: "Invoice",
    seller: "Seller",
    buyer: "Buyer",
    provider: "Service provider",
    customer: "Customer",
    code: "Tax ID",
    address: "Address",
    iban: "IBAN",
    bank: "Bank",
    number: "Invoice no.",
    date: "dated",
    dueDate: "Due date",
    purpose: "Payment reference",
    item: "No.",
    description: "Description",
    unit: "Unit",
    quantity: "Qty",
    price: "Price",
    amount: "Amount",
    subtotal: "Subtotal",
    discount: "Discount",
    vat: "VAT",
    total: "Total due",
    inWords: "Amount in words",
    signature: "Signature",
    stamp: "Stamp",
    paymentTerms: "Payable within 14 days of the invoice date.",
    note: "This invoice is not a tax invoice.",
    currency: "UAH",
    vatIncluded: "VAT",
  },
  pl: {
    invoice: "FAKTURA",
    invoiceShort: "Faktura",
    seller: "Sprzedawca",
    buyer: "Nabywca",
    provider: "Usługodawca",
    customer: "Zamawiający",
    code: "NIP/ID",
    address: "Adres",
    iban: "IBAN",
    bank: "Bank",
    number: "Faktura nr",
    date: "z dnia",
    dueDate: "Termin płatności",
    purpose: "Tytuł płatności",
    item: "Nr",
    description: "Nazwa",
    unit: "J.m.",
    quantity: "Ilość",
    price: "Cena",
    amount: "Kwota",
    subtotal: "Wartość netto",
    discount: "Rabat",
    vat: "VAT",
    total: "Do zapłaty",
    inWords: "Kwota słownie",
    signature: "Podpis",
    stamp: "Pieczątka",
    paymentTerms: "Płatność w ciągu 14 dni od daty wystawienia.",
    note: "Faktura nie jest dokumentem podatkowym.",
    currency: "UAH",
    vatIncluded: "VAT",
  },
};

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function exampleInvoice(language: "uk" | "en" | "pl" = "uk"): InvoiceData {
  const date = todayIso();
  const copy = {
    uk: {
      purpose: `Оплата за послуги згідно з рахунком № 2026-014 від ${date}`,
      items: [
        ["Розробка дизайну лендінгу", "послуга"],
        ["Адаптивна верстка сторінки", "послуга"],
        ["Консультація з брендингу", "год"],
      ],
    },
    en: {
      purpose: `Payment for services under invoice No. 2026-014 dated ${date}`,
      items: [
        ["Landing page design", "service"],
        ["Responsive page layout", "service"],
        ["Branding consultation", "hour"],
      ],
    },
    pl: {
      purpose: `Zapłata za usługi zgodnie z fakturą nr 2026-014 z dnia ${date}`,
      items: [
        ["Projekt strony docelowej", "usługa"],
        ["Responsywny układ strony", "usługa"],
        ["Konsultacja brandingowa", "godzina"],
      ],
    },
  }[language];
  return {
    template: "classic",
    accent: "#0f766e",
    currency: "UAH",
    seller: {
      kind: "fop",
      name: "ФОП Ковальчук Олена Петрівна",
      code: "3214567890",
      address: "м. Київ, вул. Антоновича, 24, оф. 7",
      iban: "UA623223132600201234567890123",
      bank: "АТ КБ «ПриватБанк», МФО 322313",
    },
    buyer: {
      kind: "tov",
      name: "ТОВ «Лінія Росту»",
      code: "43876521",
      address: "м. Київ, вул. Велика Васильківська, 72",
      iban: "UA083204782600109876543210123",
      bank: "АТ «УкрСиббанк», МФО 320478",
    },
    number: "2026-014",
    date,
    dueDate: addDays(date, 14),
    purpose: copy.purpose,
    items: [
      { id: "item-1", name: copy.items[0][0], unit: copy.items[0][1], quantity: "1", price: "24000" },
      { id: "item-2", name: copy.items[1][0], unit: copy.items[1][1], quantity: "1", price: "18000" },
      { id: "item-3", name: copy.items[2][0], unit: copy.items[2][1], quantity: "4", price: "1500" },
    ],
    vatEnabled: true,
    vatRate: 20,
    discountType: "percent",
    discountValue: "0",
  };
}

export function emptyInvoice(language: "uk" | "en" | "pl" = "uk"): InvoiceData {
  const base = exampleInvoice(language);
  return {
    ...base,
    seller: { kind: "fop", name: "", code: "", address: "", iban: "", bank: "" },
    buyer: { kind: "tov", name: "", code: "", address: "", iban: "", bank: "" },
    number: "",
    purpose: "",
    items: [{ id: "item-1", name: "", unit: "послуга", quantity: "1", price: "" }],
    vatEnabled: false,
    discountValue: "0",
  };
}

export function normalizeInvoice(value: unknown, language: "uk" | "en" | "pl" = "uk"): InvoiceData {
  const base = exampleInvoice(language);
  if (!value || typeof value !== "object") return base;
  const input = value as Partial<InvoiceData>;
  return {
    ...base,
    ...input,
    template: input.template === "modern" ? "modern" : "classic",
    accent: typeof input.accent === "string" ? input.accent : base.accent,
    currency: input.currency === "USD" || input.currency === "EUR" ? input.currency : "UAH",
    seller: { ...base.seller, ...(input.seller ?? {}) },
    buyer: { ...base.buyer, ...(input.buyer ?? {}) },
    items: Array.isArray(input.items) && input.items.length > 0 ? input.items : base.items,
    vatRate: Math.min(30, Math.max(0, Number(input.vatRate) || base.vatRate)),
    discountType: input.discountType === "amount" ? "amount" : "percent",
    discountValue: typeof input.discountValue === "string" ? input.discountValue : base.discountValue,
  };
}

export function parseNumber(value: string): number {
  const normalized = value.trim().replace(/\s|\u00A0/g, "").replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return 0;
  return Number(normalized) || 0;
}

export function lineAmount(item: InvoiceItem): number {
  return Math.round(parseNumber(item.quantity) * parseNumber(item.price) * 100) / 100;
}

export type InvoiceTotals = {
  subtotal: number;
  discount: number;
  net: number;
  vat: number;
  total: number;
};

export function invoiceTotals(invoice: InvoiceData): InvoiceTotals {
  const subtotal = Math.round(invoice.items.reduce((sum, item) => sum + lineAmount(item), 0) * 100) / 100;
  const rawDiscount =
    invoice.discountType === "percent"
      ? (subtotal * Math.min(100, Math.max(0, parseNumber(invoice.discountValue)))) / 100
      : Math.min(subtotal, Math.max(0, parseNumber(invoice.discountValue)));
  const discount = Math.round(rawDiscount * 100) / 100;
  const net = Math.round((subtotal - discount) * 100) / 100;
  const vat = invoice.vatEnabled ? Math.round(net * (Math.max(0, invoice.vatRate) / 100) * 100) / 100 : 0;
  return { subtotal, discount, net, vat, total: Math.round((net + vat) * 100) / 100 };
}

export function formatInvoiceAmount(value: number, currency: InvoiceCurrency): string {
  const [integer, decimals] = value.toFixed(2).split(".");
  return `${integer.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0")},${decimals} ${currency === "UAH" ? "грн" : currency === "USD" ? "$" : "€"}`;
}

export function invoicePlainText(invoice: InvoiceData, language: "uk" | "en" | "pl"): string {
  const labels = INVOICE_LABELS[language];
  const totals = invoiceTotals(invoice);
  return [
    `${labels.invoice} № ${invoice.number} ${labels.date} ${invoice.date}`,
    `${labels.seller}: ${invoice.seller.name}, ${labels.code}: ${invoice.seller.code}, ${labels.address}: ${invoice.seller.address}, ${labels.iban}: ${invoice.seller.iban}, ${labels.bank}: ${invoice.seller.bank}`,
    `${labels.buyer}: ${invoice.buyer.name}, ${labels.code}: ${invoice.buyer.code}, ${labels.address}: ${invoice.buyer.address}`,
    "",
    ...invoice.items.map((item, index) => `${index + 1}. ${item.name} — ${item.quantity} ${item.unit} × ${formatInvoiceAmount(parseNumber(item.price), invoice.currency)} = ${formatInvoiceAmount(lineAmount(item), invoice.currency)}`),
    "",
    `${labels.subtotal}: ${formatInvoiceAmount(totals.subtotal, invoice.currency)}`,
    totals.discount > 0 ? `${labels.discount}: ${formatInvoiceAmount(totals.discount, invoice.currency)}` : "",
    invoice.vatEnabled ? `${labels.vat} ${invoice.vatRate}%: ${formatInvoiceAmount(totals.vat, invoice.currency)}` : "",
    `${labels.total}: ${formatInvoiceAmount(totals.total, invoice.currency)}`,
    `${labels.purpose}: ${invoice.purpose}`,
  ].filter(Boolean).join("\n");
}
