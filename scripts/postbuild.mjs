import { copyFile, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const OUT = "out";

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

// Конфіг `serve` лежить у корені, але CLI шукає його всередині теки, яку віддає.
await copyFile("serve.json", join(OUT, "serve.json"));

// next/og зберігає статичні PNG без розширення. Додаємо .png, щоб будь-який
// статичний хостинг віддавав правильний Content-Type без окремих правил.
for (const file of await walk(OUT)) {
  if (file.endsWith("opengraph-image")) {
    await rename(file, `${file}.png`);
  }
}

// Кореневий layout рендерить lang="uk"; для статичного експорту виставляємо мову кожної гілки
// і водночас оновлюємо посилання на перейменовані OG-картинки.
for (const file of (await walk(OUT)).filter((item) => item.endsWith(".html"))) {
  const html = await readFile(file, "utf8");
  const rel = relative(OUT, file).split(sep).join("/");
  const locale = rel.startsWith("en/") ? "en" : rel.startsWith("pl/") ? "pl" : null;
  const localized = locale
    ? html.replace(/<html([^>]*) lang="uk"/, `<html$1 lang="${locale}"`)
    : html;
  const next = localized.replace(/\/opengraph-image(?!\.png)(?=["'?\s])/g, "/opengraph-image.png");
  if (next !== html) await writeFile(file, next);
}
