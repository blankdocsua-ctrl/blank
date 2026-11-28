import type { PageType } from "./types";

const numberFormat = new Intl.NumberFormat("uk-UA");
const compactFormat = new Intl.NumberFormat("uk-UA", { notation: "compact", maximumFractionDigits: 1 });

export function formatNumber(value: number): string {
  return numberFormat.format(Math.round(value));
}

export function formatCompact(value: number): string {
  return compactFormat.format(value);
}

export function formatPercent(value: number, digits = 0): string {
  return `${new Intl.NumberFormat("uk-UA", { maximumFractionDigits: digits }).format(value)}%`;
}

export function formatDelta(current: number, previous: number): { text: string; positive: boolean | null } {
  if (!previous) return { text: "—", positive: null };
  const delta = ((current - previous) / previous) * 100;
  return {
    text: `${delta > 0 ? "+" : ""}${new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 1 }).format(delta)}%`,
    positive: delta === 0 ? null : delta > 0,
  };
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(value: string, amount: number): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return isoDate(date);
}

export function daysBetween(from: string, to: string): number {
  return Math.floor((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / 86_400_000) + 1;
}

export function todayIso(): string {
  return isoDate(new Date());
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat("uk-UA", { day: "2-digit", month: "short" }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

export function formatDateFull(value: string): string {
  return new Intl.DateTimeFormat("uk-UA", { day: "2-digit", month: "long", year: "numeric" }).format(
    new Date(`${value}T00:00:00.000Z`),
  );
}

const DOCUMENT_LABELS: Record<string, string> = {
  "rozpyska-otrymannya-koshtiv": "Розписка про отримання грошей",
  "rozpyska-povernennya-borgu": "Розписка про повернення боргу",
  "zayava-na-vidpustku": "Заява на відпустку",
  "zayava-vidpustka-za-vlasnyi-rakhunok": "Заява на відпустку за власний рахунок",
  "zayava-pro-zvilnennya": "Заява про звільнення",
  "poyasnyuvalna-zapyska": "Пояснювальна записка",
  "zayava-na-pryjom-na-robotu": "Заява на прийом на роботу",
  "zayava-pro-perevedennya": "Заява про переведення",
  "akt-pryjomu-peredachi-kvartyry": "Акт прийому-передачі квартири",
  "pretenziya-tovar-nalezhnoi-yakosti": "Претензія: товар належної якості",
  "pretenziya-tovar-nenalezhnoi-yakosti": "Претензія: товар неналежної якості",
  "zgoda-na-obrobku-personalnyh-danyh": "Згода на обробку персональних даних",
};

const TOOL_LABELS: Record<string, string> = {
  "days-between": "Калькулятор днів",
  "date-plus": "Додавання днів",
  age: "Калькулятор віку",
  "vacation-calc": "Калькулятор відпустки",
  "ua-calendar": "Календар України",
  "qr-code": "Генератор QR-коду",
  password: "Генератор паролів",
  "iban-check": "Перевірка IBAN",
  "card-check": "Перевірка картки",
  resume: "Резюме",
  invoice: "Рахунок",
};

export function pathType(path: string): Exclude<PageType, "all"> {
  return /\/documents(\/|$)/.test(path) ? "documents" : "tools";
}

export function pathLabel(path: string): string {
  const clean = path.split("?")[0].replace(/\/+$/, "");
  if (clean === "" || clean === "/") return "Головна";
  if (/^\/(uk|en|pl)$/.test(clean)) return "Головна";
  if (/^\/(uk|en|pl)\/tools$/.test(clean)) return "Хаб інструментів";
  if (/^\/(uk|en|pl)\/drafts$/.test(clean)) return "Чернетки";
  const document = clean.match(/\/documents\/([^/]+)$/);
  if (document) return `Документ · ${DOCUMENT_LABELS[document[1]] ?? document[1].replace(/-/g, " ")}`;
  const tool = clean.match(/\/tools\/([^/]+)$/);
  if (tool) return `Інструмент · ${TOOL_LABELS[tool[1]] ?? tool[1].replace(/-/g, " ")}`;
  return clean;
}

export function pathTypeLabel(path: string): string {
  if (path === "/" || /^\/(uk|en|pl)\/?$/.test(path)) return "Головна";
  if (/\/documents(\/|$)/.test(path)) return "Документ";
  if (/\/tools(\/|$)/.test(path)) return "Інструмент";
  return "Сторінка";
}

export function channelOf(host: string, selfHost = ""): "search" | "social" | "direct" | "other" {
  const value = host.toLowerCase().replace(/^www\./, "");
  if (!value || value === selfHost.toLowerCase().replace(/^www\./, "")) return "direct";
  if (/(google|bing|duckduckgo|yahoo|yandex|ecosia|brave|search)\./.test(value) || /^(google|bing|duckduckgo|yahoo|yandex|ecosia|brave)\b/.test(value)) return "search";
  if (/(facebook|instagram|twitter|x\.com|linkedin|t\.me|telegram|reddit|pinterest|youtube|tiktok|threads|mastodon|bsky)/.test(value)) return "social";
  return "other";
}

export const CHANNEL_LABELS: Record<ReturnType<typeof channelOf>, string> = {
  search: "Пошук",
  social: "Соцмережі",
  direct: "Прямі",
  other: "Інші",
};
