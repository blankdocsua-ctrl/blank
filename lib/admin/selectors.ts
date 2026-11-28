import { addDays, channelOf, daysBetween } from "./format";
import type { Filters, Granularity, PageType, Point, StatsRow } from "./types";

export type Aggregate = { key: string; label: string; views: number; visits: number };

export type Totals = {
  views: number;
  visits: number;
  pages: number;
  countries: number;
  documentViews: number;
  toolViews: number;
  documentShare: number;
  toolsShare: number;
  pagesPerVisit: number;
};

export function isDocumentPath(path: string): boolean {
  return /\/documents(\/|$)/.test(path);
}

export function isToolPath(path: string): boolean {
  return /\/tools(\/|$)/.test(path);
}

export function matchesPageType(path: string, type: PageType): boolean {
  if (type === "all") return true;
  if (type === "documents") return isDocumentPath(path);
  return isToolPath(path);
}

export function filterRows(rows: StatsRow[], filters: Filters): StatsRow[] {
  return rows.filter(
    (row) =>
      (filters.country === "all" || row.country === filters.country) &&
      (filters.device === "all" || row.device === filters.device) &&
      matchesPageType(row.path, filters.pageType),
  );
}

export function totalsFor(rows: StatsRow[]): Totals {
  let views = 0;
  let visits = 0;
  let documentViews = 0;
  let toolViews = 0;
  const pages = new Set<string>();
  const countries = new Set<string>();
  for (const row of rows) {
    views += row.views;
    visits += row.visits;
    pages.add(row.path);
    countries.add(row.country);
    if (isDocumentPath(row.path)) documentViews += row.views;
    if (isToolPath(row.path)) toolViews += row.views;
  }
  return {
    views,
    visits,
    pages: pages.size,
    countries: countries.size,
    documentViews,
    toolViews,
    documentShare: views ? (documentViews / views) * 100 : 0,
    toolsShare: views ? (toolViews / views) * 100 : 0,
    pagesPerVisit: visits ? views / visits : 0,
  };
}

export function aggregateBy(rows: StatsRow[], keyOf: (row: StatsRow) => string): Aggregate[] {
  const map = new Map<string, Aggregate>();
  for (const row of rows) {
    const key = keyOf(row) || "—";
    const current = map.get(key) ?? { key, label: key, views: 0, visits: 0 };
    current.views += row.views;
    current.visits += row.visits;
    map.set(key, current);
  }
  return Array.from(map.values()).sort((a, b) => b.views - a.views || b.visits - a.visits);
}

export function countryOptions(rows: StatsRow[]): string[] {
  return Array.from(new Set(rows.map((row) => row.country))).sort((a, b) => a.localeCompare(b, "uk"));
}

export function deviceOptions(rows: StatsRow[]): string[] {
  return Array.from(new Set(rows.map((row) => row.device))).sort((a, b) => a.localeCompare(b, "uk"));
}

type Daily = { date: string; views: number; visits: number };

export function dailySeries(rows: StatsRow[], from: string, to: string): Daily[] {
  const map = new Map<string, Daily>();
  const count = Math.max(1, daysBetween(from, to));
  for (let index = 0; index < count; index += 1) {
    const date = addDays(from, index);
    map.set(date, { date, views: 0, visits: 0 });
  }
  for (const row of rows) {
    const point = map.get(row.date);
    if (!point) continue;
    point.views += row.views;
    point.visits += row.visits;
  }
  return Array.from(map.values());
}

function weekStart(date: string): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  const day = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() - day + 1);
  return value.toISOString().slice(0, 10);
}

function bucketize(daily: Daily[], granularity: Granularity): Daily[] {
  if (granularity === "day") return daily;
  const map = new Map<string, Daily>();
  for (const point of daily) {
    const key = weekStart(point.date);
    const current = map.get(key) ?? { date: key, views: 0, visits: 0 };
    current.views += point.views;
    current.visits += point.visits;
    map.set(key, current);
  }
  return Array.from(map.values());
}

export function dailyKpis(rows: StatsRow[], from: string, to: string): Array<{ date: string; views: number; visits: number; pagesPerVisit: number; countries: number; documentShare: number }> {
  const base = dailySeries(rows, from, to);
  const countries = new Map<string, Set<string>>();
  const docs = new Map<string, { views: number; total: number }>();
  for (const row of rows) {
    if (!countries.has(row.date)) countries.set(row.date, new Set());
    countries.get(row.date)?.add(row.country);
    const current = docs.get(row.date) ?? { views: 0, total: 0 };
    current.total += row.views;
    if (isDocumentPath(row.path)) current.views += row.views;
    docs.set(row.date, current);
  }
  return base.map((point) => ({
    date: point.date,
    views: point.views,
    visits: point.visits,
    pagesPerVisit: point.visits ? point.views / point.visits : 0,
    countries: countries.get(point.date)?.size ?? 0,
    documentShare: docs.get(point.date)?.total ? ((docs.get(point.date)?.views ?? 0) / (docs.get(point.date)?.total ?? 1)) * 100 : 0,
  }));
}

export function buildPoints(
  rows: StatsRow[],
  previousRows: StatsRow[],
  currentRange: { from: string; to: string },
  previousRange: { from: string; to: string },
  granularity: Granularity,
): Point[] {
  const current = bucketize(dailySeries(rows, currentRange.from, currentRange.to), granularity);
  const previous = bucketize(dailySeries(previousRows, previousRange.from, previousRange.to), granularity);
  return current.map((point, index) => ({
    key: point.date,
    date: point.date,
    label: point.date,
    views: point.views,
    visits: point.visits,
    previousViews: previous[index]?.views ?? 0,
    previousVisits: previous[index]?.visits ?? 0,
  }));
}

export function channelTotals(rows: StatsRow[], selfHost: string): Array<Aggregate & { channel: ReturnType<typeof channelOf> }> {
  const map = new Map<ReturnType<typeof channelOf>, Aggregate>();
  const labels: Record<ReturnType<typeof channelOf>, string> = {
    search: "Пошук",
    social: "Соцмережі",
    direct: "Прямі",
    other: "Інші",
  };
  for (const row of rows) {
    const channel = channelOf(row.referer, selfHost);
    const current = map.get(channel) ?? { key: channel, label: labels[channel], views: 0, visits: 0 };
    current.views += row.views;
    current.visits += row.visits;
    map.set(channel, current);
  }
  return (["search", "social", "direct", "other"] as const)
    .map((channel) => map.get(channel) ?? { key: channel, label: labels[channel], views: 0, visits: 0 })
    .map((item) => ({ ...item, channel: item.key as ReturnType<typeof channelOf> }));
}

export function shareOf(value: number, total: number): number {
  return total ? (value / total) * 100 : 0;
}

export function topAggregates(rows: StatsRow[], keyOf: (row: StatsRow) => string, limit = 8): Aggregate[] {
  return aggregateBy(rows, keyOf).slice(0, limit);
}
