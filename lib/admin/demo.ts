import { addDays, daysBetween, todayIso } from "./format";
import type { StatsRow } from "./types";

const COUNTRIES = [
  "Ukraine", "Ukraine", "Ukraine", "Poland", "Germany", "United States", "United Kingdom",
  "Canada", "Czechia", "France", "Netherlands", "Spain", "Italy", "Sweden", "Moldova",
];
const DEVICES = ["Desktop", "Desktop", "Mobile", "Mobile", "Mobile", "Tablet"];
const BROWSERS = ["Chrome", "Chrome", "Safari", "Firefox", "Edge", "Samsung Internet"];
const SYSTEMS: Record<string, string[]> = {
  Desktop: ["Windows", "Mac OS", "Linux"],
  Mobile: ["Android", "iOS"],
  Tablet: ["iOS", "Android"],
};
const PAGES = [
  "/uk/", "/en/", "/pl/",
  "/uk/documents/rozpyska-otrymannya-koshtiv/",
  "/uk/documents/zayava-na-vidpustku/",
  "/uk/documents/zayava-pro-zvilnennya/",
  "/uk/documents/akt-pryjomu-peredachi-kvartyry/",
  "/en/documents/rozpyska-otrymannya-koshtiv/",
  "/pl/documents/zayava-na-vidpustku/",
  "/uk/tools/days-between/", "/uk/tools/ua-calendar/", "/uk/tools/qr-code/",
  "/uk/tools/password/", "/en/tools/iban-check/", "/pl/tools/card-check/",
  "/uk/tools/resume/", "/uk/tools/invoice/", "/uk/drafts/",
  "/en/tools/days-between/", "/pl/tools/ua-calendar/",
];
const REFERERS = [
  "", "", "", "", "www.google.com", "www.google.com", "www.google.com",
  "www.bing.com", "duckduckgo.com", "www.facebook.com", "instagram.com",
  "www.linkedin.com", "t.me", "www.reddit.com", "news.ycombinator.com",
];

function random(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function build(from: string, to: string, salt: string): StatsRow[] {
  const rng = random(seedOf(`${from}|${to}|${salt}`));
  const days = Math.max(1, Math.min(366, daysBetween(from, to)));
  const rows: StatsRow[] = [];
  for (let dayIndex = 0; dayIndex < days; dayIndex += 1) {
    const date = addDays(from, dayIndex);
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00.000Z`).getUTCDay());
    const dailyRows = 18 + Math.floor(rng() * 10);
    for (let index = 0; index < dailyRows; index += 1) {
      const device = pick(rng, DEVICES);
      const views = Math.max(1, Math.round((weekend ? 2 : 4) + rng() * 17));
      const visits = Math.max(1, Math.round(views * (0.48 + rng() * 0.32)));
      rows.push({
        date,
        path: pick(rng, PAGES),
        country: pick(rng, COUNTRIES),
        device,
        browser: pick(rng, BROWSERS),
        os: pick(rng, SYSTEMS[device]),
        referer: pick(rng, REFERERS),
        views,
        visits: Math.min(views, visits),
      });
    }
  }
  return rows;
}

export function makeDemo(from: string, to: string): { rows: StatsRow[]; previousRows: StatsRow[]; previousFrom: string; previousTo: string } {
  const days = Math.max(1, daysBetween(from, to));
  const previousTo = addDays(from, -1);
  const previousFrom = addDays(previousTo, -(days - 1));
  return {
    rows: build(from, to, "current"),
    previousRows: build(previousFrom, previousTo, "previous"),
    previousFrom,
    previousTo,
  };
}

export function defaultDemoRange(days = 30): { from: string; to: string } {
  const to = todayIso();
  return { from: addDays(to, -(days - 1)), to };
}
