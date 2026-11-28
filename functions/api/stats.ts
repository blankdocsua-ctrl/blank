import { fetchRumStats, StatsError } from "../_lib/cf";
import type { Context, StatsRow } from "../_lib/cf";
import { verifySession } from "../_lib/auth";
import { json } from "../_lib/http";
import { readCache, writeCache, type StatsPayload } from "../_lib/cache";

const DAY_MS = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function day(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function validDay(value: string): boolean {
  return ISO_DATE.test(value) && !Number.isNaN(day(value).getTime()) && iso(day(value)) === value;
}

function rangeDays(from: string, to: string): number {
  return Math.floor((day(to).getTime() - day(from).getTime()) / DAY_MS) + 1;
}

function clean(rows: StatsRow[]): StatsRow[] {
  return rows.filter((row) => !row.path.startsWith("/admin") && !row.path.startsWith("/api/"));
}

export const onRequestGet = async (context: Context): Promise<Response> => {
  const { request, env, waitUntil } = context;
  const authorized = await verifySession(request, env.ADMIN_SESSION_SECRET ?? "");
  if (!authorized) return json({ error: "unauthorized", message: "Потрібен вхід власника." }, 401);

  const url = new URL(request.url);
  const today = new Date();
  const defaultTo = iso(today);
  const defaultFrom = iso(new Date(today.getTime() - 29 * DAY_MS));
  const from = url.searchParams.get("from") ?? defaultFrom;
  const to = url.searchParams.get("to") ?? defaultTo;

  if (!validDay(from) || !validDay(to)) {
    return json({ error: "bad_range", message: "Дати мають бути у форматі YYYY-MM-DD." }, 400);
  }
  const days = rangeDays(from, to);
  if (days < 1) return json({ error: "bad_range", message: "Початкова дата пізніша за кінцеву." }, 400);
  if (days > 366) return json({ error: "bad_range", message: "Максимальний діапазон — 366 днів." }, 400);

  const previousTo = iso(new Date(day(from).getTime() - DAY_MS));
  const previousFrom = iso(new Date(day(previousTo).getTime() - (days - 1) * DAY_MS));

  const cacheUrl = new URL(request.url);
  cacheUrl.search = `?from=${from}&to=${to}`;
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });
  const cached = await readCache(cacheKey);
  if (cached) {
    return json({ ...cached, cache: "hit" }, 200, { "X-Stats-Cache": "HIT" });
  }

  try {
    const result = await fetchRumStats(env, from, to, previousFrom, previousTo);
    const payload: StatsPayload = {
      status: "live",
      generatedAt: new Date().toISOString(),
      range: { from, to, days },
      previousRange: { from: previousFrom, to: previousTo, days },
      rows: clean(result.rows),
      previousRows: clean(result.previousRows),
      truncated: result.truncated,
    };
    await writeCache(cacheKey, payload, waitUntil);
    return json({ ...payload, cache: "miss" }, 200, { "X-Stats-Cache": "MISS" });
  } catch (error) {
    if (error instanceof StatsError) {
      const status = error.code === "not_configured" ? 503 : 502;
      console.error(
        "[stats] request_failed",
        JSON.stringify({ code: error.code, message: error.message, detail: error.detail }),
      );
      return json(
        {
          error: error.code,
          message: error.message,
          hint: error.hint,
          missing: error.missing,
          detail: error.detail,
        },
        status,
      );
    }
    console.error("[stats] unexpected", error instanceof Error ? error.message : "unknown");
    return json(
      {
        error: "unexpected",
        message: "Не вдалося отримати статистику через неочікувану помилку.",
        hint: "Повторіть запит. Якщо помилка повторюється, перегляньте лог Functions у Cloudflare.",
      },
      500,
    );
  }
};

