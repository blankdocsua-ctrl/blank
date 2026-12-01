import type { Category } from "@/lib/documents";

export type CategorySlug =
  | "robota"
  | "finansy"
  | "zhytlo"
  | "prava-spozhyvachiv"
  | "personalni-dani"
  | "pobut"
  | "zvernennia";

export type CategoryMeta = {
  id: Category;
  slug: CategorySlug;
  /** Основний колір категорії з дизайн-системи. */
  color: string;
  /** Тло для бейджів і карток. */
  soft: string;
  /** Колір рамки. */
  border: string;
};

/**
 * Порядок категорій на головній і в навігації — редакційний.
 * Слаги не змінюються: вони вже в індексах і sitemap.
 */
export const CATEGORY_META: CategoryMeta[] = [
  { id: "work", slug: "robota", color: "#1a49c9", soft: "#e6ecff", border: "#b3c4f7" },
  { id: "finance", slug: "finansy", color: "#0d6e63", soft: "#e0f1ec", border: "#a6d5ca" },
  { id: "housing", slug: "zhytlo", color: "#8a5210", soft: "#f7ebd7", border: "#e3c99b" },
  {
    id: "consumer",
    slug: "prava-spozhyvachiv",
    color: "#9c1b3c",
    soft: "#f8e1e7",
    border: "#e4b0be",
  },
  {
    id: "personal",
    slug: "personalni-dani",
    color: "#5b21b6",
    soft: "#ede5ff",
    border: "#c9b5f2",
  },
  { id: "household", slug: "pobut", color: "#4f6218", soft: "#eef3d8", border: "#c9d9a1" },
  { id: "appeals", slug: "zvernennia", color: "#145a75", soft: "#dff1f8", border: "#a8d3e2" },
];

const BY_ID = new Map(CATEGORY_META.map((item) => [item.id, item]));
const BY_SLUG = new Map(CATEGORY_META.map((item) => [item.slug, item]));

export function categoryMeta(category: Category): CategoryMeta {
  return BY_ID.get(category) ?? CATEGORY_META[0];
}

export function categoryBySlug(slug: string): CategoryMeta | undefined {
  return BY_SLUG.get(slug as CategorySlug);
}

export function categoryPath(category: Category): string {
  return `/categories/${categoryMeta(category).slug}`;
}
