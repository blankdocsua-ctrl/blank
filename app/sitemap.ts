import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { CATEGORY_META } from "@/lib/categories";
import { DOCUMENTS } from "@/lib/documents";
import { TOOLS } from "@/lib/tools";
import { absoluteUrl, localeAlternates, localePath } from "@/lib/site";

// Статичний експорт: маршрут генерується під час збірки.
export const dynamic = "force-static";

const PATHS = [
  "/",
  "/tools",
  "/drafts",
  ...CATEGORY_META.map((category) => `/categories/${category.slug}`),
  ...TOOLS.map((tool) => `/tools/${tool.slug}`),
  ...DOCUMENTS.map((doc) => `/documents/${doc.slug}`),
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-01T00:00:00.000Z");
  return routing.locales.flatMap((locale) =>
    PATHS.map((path) => ({
      url: absoluteUrl(localePath(locale, path)),
      lastModified,
      changeFrequency: path === "/" || path === "/tools" ? "weekly" : "monthly",
      priority: path === "/" ? 1 : path === "/tools" ? 0.8 : path.startsWith("/categories/") ? 0.6 : 0.7,
      alternates: { languages: localeAlternates(path) },
    })),
  );
}
