import { readFile } from "node:fs/promises";

export async function readEnvFile(path = ".env.production") {
  try {
    return parseEnv(await readFile(path, "utf8"));
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return {};
    throw error;
  }
}

export function parseEnv(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!match || line.trimStart().startsWith("#")) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

export async function loadProductionEnv() {
  const fileEnv = await readEnvFile();
  const env = { ...process.env };
  for (const [key, value] of Object.entries(fileEnv)) {
    if (!env[key]) env[key] = value;
  }
  return env;
}

export function validateSiteUrl(value) {
  const raw = value?.trim();
  if (!raw) throw new Error("NEXT_PUBLIC_SITE_URL не задано. Додайте домен у .env.production або в env перед збіркою.");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL має бути повною адресою, наприклад https://blank-ua.pages.dev. Отримано: ${raw}`);
  }
  if (url.protocol !== "https:") throw new Error("NEXT_PUBLIC_SITE_URL для продакшену має починатися з https://.");
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(url.hostname)) {
    throw new Error("NEXT_PUBLIC_SITE_URL не може вказувати на localhost у продакшен-збірці.");
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error("NEXT_PUBLIC_SITE_URL має містити лише домен без шляху, параметрів і якоря.");
  }
  return url.origin;
}
