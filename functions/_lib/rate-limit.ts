import { sha256 } from "./auth";
import { clientIp } from "./http";

type Entry = { failures: number; resetAt: number };
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const buckets = new Map<string, Entry>();
let calls = 0;

// Ключ — хеш IP, а не сам IP: у пам'яті функції не лишається адреси відвідувача.
async function bucketKey(request: Request, secret: string): Promise<string> {
  const bytes = await sha256(`${clientIp(request)}|${secret}`);
  return Array.from(bytes.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function prune(now: number): void {
  if (++calls % 50 !== 0) return;
  for (const [key, entry] of buckets) if (entry.resetAt <= now) buckets.delete(key);
}

export async function checkLoginLimit(
  request: Request,
  secret: string,
): Promise<{ limited: boolean; retryAfter: number; key: string }> {
  const now = Date.now();
  prune(now);
  const key = await bucketKey(request, secret);
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    if (entry) buckets.delete(key);
    return { limited: false, retryAfter: 0, key };
  }
  return {
    limited: entry.failures >= MAX_ATTEMPTS,
    retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    key,
  };
}

export function recordFailure(key: string): number {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { failures: 1, resetAt: now + WINDOW_MS });
    return 1;
  }
  current.failures += 1;
  return current.failures;
}

export function clearFailures(key: string): void {
  buckets.delete(key);
}
