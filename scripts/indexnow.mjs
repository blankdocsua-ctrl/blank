import { readdir, readFile } from "node:fs/promises";
import { loadProductionEnv, validateSiteUrl } from "./env.mjs";

const env = await loadProductionEnv();
const origin = validateSiteUrl(env.NEXT_PUBLIC_SITE_URL);

const keyFile = (await readdir("public")).find((name) => /^[a-f0-9]{32}\.txt$/.test(name));
if (!keyFile) throw new Error("Не знайдено ключ IndexNow у public/");
const key = keyFile.replace(/\.txt$/, "");

const sitemap = await readFile("out/sitemap.xml", "utf8");
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (urlList.length === 0) throw new Error("Sitemap порожній");

const payload = {
  host: new URL(origin).host,
  key,
  keyLocation: origin + "/" + keyFile,
  urlList,
};

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload),
});

console.log("[indexnow] URL: " + urlList.length);
console.log("[indexnow] keyLocation: " + payload.keyLocation);
console.log("[indexnow] status: " + response.status);
if (response.status !== 200 && response.status !== 202) {
  console.error(await response.text());
  process.exit(1);
}
