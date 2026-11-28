import { copyFile, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT = "out";
const LOCALES = ["en", "pl"];

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

// Конфіг `serve` лежить у корені, але CLI шукає його всередині теки, яку віддає.
await copyFile("serve.json", join(OUT, "serve.json"));

// Кореневий layout рендерить lang="uk"; для статичного експорту виставляємо мову кожної гілки.
for (const locale of LOCALES) {
  const files = await htmlFiles(join(OUT, locale));
  for (const file of files) {
    const html = await readFile(file, "utf8");
    const next = html.replace(/<html([^>]*) lang="uk"/, `<html$1 lang="${locale}"`);
    if (next !== html) await writeFile(file, next);
  }
}
