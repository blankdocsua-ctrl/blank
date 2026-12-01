import { access, readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { loadProductionEnv, validateSiteUrl } from "./env.mjs";

const OUT = "out";
const issues = [];

function fail(message) {
  issues.push(message);
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else files.push(path);
  }
  return files;
}

function tags(html, name) {
  return html.match(new RegExp("<" + name + "\\b[^>]*>", "gi")) || [];
}

function attr(tag, name) {
  const match = new RegExp("\\b" + name + "\\s*=\\s*\"([^\"]*)\"", "i").exec(tag);
  return match ? match[1] : "";
}

function pagePath(rel) {
  const noIndex = rel.replace(/index\.html$/, "");
  const clean = noIndex.split(sep).join("/").replace(/\/+$/, "");
  return "/" + clean + (clean ? "/" : "");
}

function checkUrl(value, label, rel) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.origin !== origin) fail(rel + ": " + label + " вказує на " + url.origin + ", очікується " + origin);
  } catch {
    fail(rel + ": " + label + " має некоректну адресу " + value);
  }
}

let origin;
try {
  const env = await loadProductionEnv();
  origin = validateSiteUrl(env.NEXT_PUBLIC_SITE_URL);
} catch (error) {
  console.error("\n[verify:urls] " + (error instanceof Error ? error.message : String(error)) + "\n");
  process.exit(1);
}

let htmlFiles = [];
try {
  htmlFiles = (await walk(OUT)).filter((file) => file.endsWith(".html"));
} catch {
  console.error("\n[verify:urls] Не знайдено теку out/. Спочатку виконайте npm run build:prod.\n");
  process.exit(1);
}

const localhostPattern = /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|:3000\b/i;
let checkedPages = 0;

for (const file of htmlFiles) {
  const rel = relative(OUT, file).split(sep).join("/");
  const html = await readFile(file, "utf8");
  if (localhostPattern.test(html)) fail(rel + ": знайдено localhost у HTML");
  const isAdmin = rel === "admin/index.html" || rel.startsWith("admin/");
  const isRootRedirect = rel === "index.html";
  const isNotFound = rel === "404.html" || rel === "404/index.html" || rel === "_not-found/index.html";
  if (isAdmin || isRootRedirect || isNotFound) continue;
  checkedPages += 1;

  const canonical = tags(html, "link").filter((tag) => /\brel\s*=\s*"canonical"/i.test(tag));
  if (canonical.length !== 1) {
    fail(rel + ": очікується рівно один canonical, знайдено " + canonical.length);
  } else {
    const href = attr(canonical[0], "href");
    const expected = origin + pagePath(rel);
    if (href !== expected) fail(rel + ": canonical " + href + " не збігається з " + expected);
    checkUrl(href, "canonical", rel);
  }

  const alternates = tags(html, "link").filter((tag) => /\brel\s*=\s*"alternate"/i.test(tag) && /\bhreflang\s*=/i.test(tag));
  if (alternates.length < 3) fail(rel + ": знайдено " + alternates.length + " hreflang-посилань, очікується щонайменше 3");
  for (const tag of alternates) checkUrl(attr(tag, "href"), "hreflang", rel);

  const ogUrl = tags(html, "meta").filter((tag) => attr(tag, "property") === "og:url");
  if (ogUrl.length !== 1) fail(rel + ": очікується один og:url, знайдено " + ogUrl.length);
  for (const tag of ogUrl) checkUrl(attr(tag, "content"), "og:url", rel);

  const ogImages = tags(html, "meta").filter((tag) => attr(tag, "property") === "og:image");
  for (const tag of ogImages) {
    const content = attr(tag, "content");
    checkUrl(content, "og:image", rel);
    if (content.startsWith(origin + "/")) {
      const pathname = decodeURIComponent(new URL(content).pathname);
      try {
        await access(join(OUT, pathname.replace(/^\/+/, "")));
      } catch {
        fail(rel + ": og:image не має файлу " + pathname);
      }
    }
  }
}

const sitemap = await readFile(join(OUT, "sitemap.xml"), "utf8").catch(() => "");
const robots = await readFile(join(OUT, "robots.txt"), "utf8").catch(() => "");
if (!sitemap) fail("sitemap.xml не знайдено в out/");
if (!robots) fail("robots.txt не знайдено в out/");
if (localhostPattern.test(sitemap)) fail("sitemap.xml: знайдено localhost");
if (localhostPattern.test(robots)) fail("robots.txt: знайдено localhost");

const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (locs.length === 0) fail("sitemap.xml не містить <loc>");
if (locs.length !== 123) fail("sitemap.xml: очікується 123 URL, знайдено " + locs.length);
const seen = new Set();
for (const loc of locs) {
  checkUrl(loc, "sitemap loc", "sitemap.xml");
  if (seen.has(loc)) fail("sitemap.xml: дубль " + loc);
  seen.add(loc);
  if (/\/admin(?:\/|$)/.test(loc)) fail("sitemap.xml: знайдено приватний URL " + loc);

  const pathname = decodeURIComponent(new URL(loc).pathname);
  const file = join(OUT, pathname.endsWith("/") ? pathname + "index.html" : pathname + "/index.html");
  try {
    await access(file);
  } catch {
    fail("sitemap.xml: " + loc + " не має сторінки " + relative(OUT, file).split(sep).join("/"));
  }
}
for (const match of sitemap.matchAll(/href="([^"]+)"/g)) {
  if (/^https?:\/\//i.test(match[1])) checkUrl(match[1], "sitemap alternate", "sitemap.xml");
}

if (!robots.includes("Sitemap: " + origin + "/sitemap.xml")) fail("robots.txt: Sitemap не вказує на " + origin + "/sitemap.xml");
if (!/^Host:\s*\S+/m.test(robots) || !robots.includes("Host: " + origin)) fail("robots.txt: Host не вказує на " + origin);
if (!/Disallow:\s*\/admin\b/.test(robots)) fail("robots.txt: немає Disallow: /admin");

if (issues.length > 0) {
  console.error("\n[verify:urls] Перевірка не пройдена. Проблем: " + issues.length);
  for (const message of issues.slice(0, 30)) console.error(" • " + message);
  if (issues.length > 30) console.error(" • ...та ще " + (issues.length - 30));
  console.error("");
  process.exit(1);
}

console.log("[verify:urls] OK: " + checkedPages + " сторінок, " + locs.length + " URL у sitemap.");
console.log("[verify:urls] Домен: " + origin);
console.log("[verify:urls] localhost, 127.0.0.1 і :3000 не знайдено.");
console.log("[verify:urls] canonical, hreflang, og:url і og:image вказують на " + origin + ".");
