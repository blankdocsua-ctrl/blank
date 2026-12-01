import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const OUT = "out";
const LOCALES = ["uk", "en", "pl"];
const CATEGORY_SLUGS = {
  work: "robota",
  finance: "finansy",
  housing: "zhytlo",
  consumer: "prava-spozhyvachiv",
  personal: "personalni-dani",
  household: "pobut",
  appeals: "zvernennia",
};

const problems = [];
const fail = (message) => problems.push(message);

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

const messages = {};
for (const locale of LOCALES) {
  messages[locale] = JSON.parse(await readFile(`messages/${locale}.json`, "utf8"));
}

function parseJsonLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks
    .map((match) => {
      try {
        return JSON.parse(match[1]);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function metaContent(html, property) {
  const tags = [...html.matchAll(/<meta\b[^>]*>/g)].map((match) => match[0]);
  for (const tag of tags) {
    const key = tag.match(/(?:property|name)="([^"]*)"/);
    if (key && key[1] === property) {
      const content = tag.match(/content="([^"]*)"/);
      return content ? content[1] : "";
    }
  }
  return "";
}

const docs = Object.keys(messages.uk.Docs);

for (const locale of LOCALES) {
  for (const slug of docs) {
    const file = join(OUT, locale, "documents", slug, "index.html");
    const html = await readFile(file, "utf8");
    const doc = messages[locale].Docs[slug];
    const page = messages[locale].DocumentPage;

    if (!html.includes(page.exampleTitle)) fail(file + ": немає блоку прикладу");
    if (!html.includes(page.exampleNote)) fail(file + ": немає позначки про вигадані дані");
    if (!html.includes("data-example-text")) fail(file + ": приклад не в сирому HTML");

    const blocks = parseJsonLd(html);
    const breadcrumb = blocks.find((block) => block["@type"] === "BreadcrumbList");
    if (!breadcrumb || breadcrumb.itemListElement.length !== 4) fail(file + ": BreadcrumbList не з 4 рівнів");

    const faq = blocks.find((block) => block["@type"] === "FAQPage");
    if (!faq) fail(file + ": немає FAQPage");
    else {
      const expected = doc.help.map((item) => item.q + "|" + item.a);
      const actual = faq.mainEntity.map((item) => item.name + "|" + item.acceptedAnswer.text);
      if (JSON.stringify(expected) !== JSON.stringify(actual)) fail(file + ": FAQPage не збігається з довідкою");
    }

    const howTo = blocks.find((block) => block["@type"] === "HowTo");
    if (!howTo) fail(file + ": немає HowTo");
    else if (JSON.stringify(howTo.step.map((step) => step.text)) !== JSON.stringify(doc.nextSteps)) {
      fail(file + ": HowTo не збігається з кроками");
    }

    const image = metaContent(html, "og:image");
    if (!image.endsWith(`/documents/${slug}/opengraph-image.png`)) fail(file + ": og:image " + image);
    if (metaContent(html, "twitter:card") !== "summary_large_image") fail(file + ": twitter:card не summary_large_image");
    if (!html.includes("/categories/")) fail(file + ": немає посилання на категорію");
  }
}

const cats = Object.keys(messages.uk.CategoryPages.items);
for (const locale of LOCALES) {
  for (const id of cats) {
    const slug = CATEGORY_SLUGS[id];
    const file = join(OUT, locale, "categories", slug, "index.html");
    const html = await readFile(file, "utf8");
    const copy = messages[locale].CategoryPages.items[id];
    const blocks = parseJsonLd(html);

    const breadcrumb = blocks.find((block) => block["@type"] === "BreadcrumbList");
    if (!breadcrumb || breadcrumb.itemListElement.length !== 2) fail(file + ": BreadcrumbList не з 2 рівнів");

    const faq = blocks.find((block) => block["@type"] === "FAQPage");
    if (!faq) fail(file + ": немає FAQPage");
    else {
      const expected = copy.faq.map((item) => item.q + "|" + item.a);
      const actual = faq.mainEntity.map((item) => item.name + "|" + item.acceptedAnswer.text);
      if (JSON.stringify(expected) !== JSON.stringify(actual)) fail(file + ": FAQPage не збігається з видимим текстом");
    }

    if (!html.includes(copy.h1)) fail(file + ": немає H1");

    for (const docSlug of Object.keys(copy.forWhat)) {
      if (!html.includes(messages[locale].Docs[docSlug].title)) fail(file + ": немає документа " + docSlug);
      if (!html.includes(copy.forWhat[docSlug])) fail(file + ": немає рядка «для чого» для " + docSlug);
    }

    const image = metaContent(html, "og:image");
    if (!image.endsWith(`/categories/${slug}/opengraph-image.png`)) fail(file + ": og:image " + image);
    if (metaContent(html, "twitter:card") !== "summary_large_image") fail(file + ": twitter:card не summary_large_image");
  }
}

const toolsSource = await readFile("lib/tools.ts", "utf8");
const toolSlugs = [...toolsSource.matchAll(/\{ slug: "([^"]+)", category:/g)].map((match) => match[1]);
for (const locale of LOCALES) {
  const pages = [
    { file: join(OUT, locale, "index.html"), image: `/${locale}/opengraph-image.png` },
    { file: join(OUT, locale, "tools", "index.html"), image: `/${locale}/tools/opengraph-image.png` },
    { file: join(OUT, locale, "drafts", "index.html"), image: `/${locale}/drafts/opengraph-image.png` },
    ...toolSlugs.map((slug) => ({
      file: join(OUT, locale, "tools", slug, "index.html"),
      image: `/${locale}/tools/${slug}/opengraph-image.png`,
    })),
  ];
  for (const item of pages) {
    const html = await readFile(item.file, "utf8");
    if (!metaContent(html, "og:image").endsWith(item.image)) fail(item.file + ": og:image не той");
    if (metaContent(html, "twitter:card") !== "summary_large_image") fail(item.file + ": twitter:card не той");
  }
}

const ogFiles = (await walk(OUT)).filter((file) => file.endsWith(`${sep}opengraph-image.png`));
if (ogFiles.length !== 123) fail("OG: очікується 123, знайдено " + ogFiles.length);
for (const file of ogFiles) {
  const buffer = await readFile(file);
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width !== 1200 || height !== 630) fail(file + ": не 1200×630");
  if (buffer.length > 120 * 1024) fail(file + ": " + buffer.length + " байт, більше 120 КБ");
}

const admin = await readFile(join(OUT, "admin", "index.html"), "utf8");
if (!/noindex/i.test(admin)) fail("admin: немає noindex");
if (admin.includes("cloudflareinsights")) fail("admin: є beacon");
if (admin.includes("google-site-verification")) fail("admin: є GSC");

const sitemap = await readFile(join(OUT, "sitemap.xml"), "utf8");
if (sitemap.includes("/admin")) fail("sitemap: є admin");
const locCount = (sitemap.match(/<loc>/g) ?? []).length;
if (locCount !== 123) fail("sitemap: очікується 123 URL, знайдено " + locCount);
for (const slug of Object.values(CATEGORY_SLUGS)) {
  if (!sitemap.includes(`/uk/categories/${slug}/`)) fail("sitemap: немає категорії " + slug);
}

const htmlFiles = (await walk(OUT)).filter((file) => file.endsWith(".html"));
const missing = new Map();
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  for (const match of html.matchAll(/href="([^"]*)"/g)) {
    const href = match[1];
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const pathOnly = href.split("#")[0].split("?")[0];
    if (!pathOnly) continue;
    const target = pathOnly.endsWith("/")
      ? join(OUT, pathOnly, "index.html")
      : join(OUT, pathOnly);
    try {
      await stat(target);
    } catch {
      missing.set(href, (missing.get(href) ?? 0) + 1);
    }
  }
}
for (const [href, count] of missing) fail("бите посилання " + href + " (" + count + ")");

for (const file of htmlFiles) {
  const rel = relative(OUT, file).split(sep).join("/");
  if (rel.startsWith("admin/") || rel === "index.html" || rel === "404.html" || rel === "404/index.html" || rel === "_not-found/index.html") continue;
  const html = await readFile(file, "utf8");
  if (/noindex/i.test(metaContent(html, "robots"))) fail(file + ": випадковий noindex");
}

if (problems.length) {
  console.error("[audit] Проблем: " + problems.length);
  for (const problem of problems.slice(0, 40)) console.error(" • " + problem);
  if (problems.length > 40) console.error(" • ...та ще " + (problems.length - 40));
  process.exit(1);
}
console.log("[audit] OK: 20 документів × 3, 21 категорія, 123 OG-картинки, sitemap, admin, посилання.");
