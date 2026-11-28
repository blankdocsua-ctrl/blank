import type { StatsRow } from "./cf";

export type StatsPayload = {
  status: "live";
  generatedAt: string;
  range: { from: string; to: string; days: number };
  previousRange: { from: string; to: string; days: number };
  rows: StatsRow[];
  previousRows: StatsRow[];
  truncated: boolean;
};

// Cloudflare Cache API: 5 хвилин на периметрі, щоб не витрачати ліміт GraphQL і Functions.
const TTL_SECONDS = 300;

function cacheStorage(): Cache | null {
  try {
    const store = (caches as unknown as { default?: Cache }).default;
    return store ?? null;
  } catch {
    return null;
  }
}

export async function readCache(request: Request): Promise<StatsPayload | null> {
  const store = cacheStorage();
  if (!store) return null;
  try {
    const hit = await store.match(request);
    if (!hit) return null;
    return (await hit.json()) as StatsPayload;
  } catch {
    return null;
  }
}

export async function writeCache(request: Request, payload: StatsPayload, waitUntil: (p: Promise<unknown>) => void): Promise<void> {
  const store = cacheStorage();
  if (!store) return;
  const response = new Response(JSON.stringify(payload), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `max-age=${TTL_SECONDS}` },
  });
  waitUntil(store.put(request, response).catch(() => undefined));
}
