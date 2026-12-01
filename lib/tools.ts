export type ToolCategory = "dates" | "finance" | "generators" | "calendar" | "career";

export type ToolIcon =
  | "calendar-days"
  | "calendar-plus"
  | "cake"
  | "palmtree"
  | "calendar-check"
  | "qr-code"
  | "key-round"
  | "landmark"
  | "credit-card"
  | "calendar-heart"
  | "id-card"
  | "receipt-text";

export type ToolDefinition = {
  slug: string;
  category: ToolCategory;
  icon: ToolIcon;
};

export const TOOL_CATEGORIES: ToolCategory[] = ["dates", "calendar", "generators", "finance", "career"];

/**
 * Усі маршрути інструментів. Чотири датні сторінки лишаються окремими SEO-входами,
 * але рендерять один калькулятор. workdays більше не має сторінки.
 */
export const TOOLS: ToolDefinition[] = [
  { slug: "days-between", category: "dates", icon: "calendar-days" },
  { slug: "date-plus", category: "dates", icon: "calendar-plus" },
  { slug: "age", category: "dates", icon: "cake" },
  { slug: "vacation-calc", category: "dates", icon: "palmtree" },
  { slug: "ua-calendar", category: "calendar", icon: "calendar-heart" },
  { slug: "qr-code", category: "generators", icon: "qr-code" },
  { slug: "password", category: "generators", icon: "key-round" },
  { slug: "iban-check", category: "finance", icon: "landmark" },
  { slug: "card-check", category: "finance", icon: "credit-card" },
  { slug: "resume", category: "career", icon: "id-card" },
  { slug: "invoice", category: "finance", icon: "receipt-text" },
];

/** Один канонічний вхід для чотирьох датних режимів. */
export const DATE_TOOL_SLUG = "days-between";
export const DATE_TOOL_SLUGS = ["days-between", "date-plus", "vacation-calc", "age"] as const;
export type DateToolSlug = (typeof DATE_TOOL_SLUGS)[number];

export function isDateTool(slug: string): slug is DateToolSlug {
  return (DATE_TOOL_SLUGS as readonly string[]).includes(slug);
}

/** Індекс, хаб, пошук і «Схожі» показують по одній картці на датний калькулятор. */
export const INDEX_TOOLS: ToolDefinition[] = TOOLS.filter(
  (tool) => !isDateTool(tool.slug) || tool.slug === DATE_TOOL_SLUG,
);

export function getTool(slug: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

export function toolCardKey(slug: string): string {
  return slug === DATE_TOOL_SLUG ? "date-calculator" : slug;
}

export function relatedTools(slug: string, limit = 3): ToolDefinition[] {
  const current = getTool(slug);
  if (!current) return INDEX_TOOLS.slice(0, limit);
  const same = INDEX_TOOLS.filter(
    (tool) =>
      tool.slug !== slug &&
      tool.category === current.category &&
      !(isDateTool(slug) && isDateTool(tool.slug)),
  );
  const rest = INDEX_TOOLS.filter(
    (tool) =>
      tool.slug !== slug &&
      tool.category !== current.category &&
      !(isDateTool(slug) && isDateTool(tool.slug)),
  );
  return [...same, ...rest].slice(0, limit);
}

/** Акценти беруть кольори з наявних токенів дизайн-системи. */
export const TOOL_ACCENTS: Record<ToolCategory, { color: string; soft: string; border: string }> = {
  dates: { color: "var(--work)", soft: "var(--work-soft)", border: "var(--work-border)" },
  finance: { color: "var(--finance)", soft: "var(--finance-soft)", border: "var(--finance-border)" },
  generators: { color: "var(--personal)", soft: "var(--personal-soft)", border: "var(--personal-border)" },
  calendar: { color: "var(--housing)", soft: "var(--housing-soft)", border: "var(--housing-border)" },
  career: { color: "var(--work)", soft: "var(--work-soft)", border: "var(--work-border)" },
};

/** Ті самі кольори у hex — для генерації OG-картинок без CSS-змінних. */
export const TOOL_OG_COLORS: Record<ToolCategory, string> = {
  dates: "#1a49c9",
  finance: "#0d6e63",
  generators: "#5b21b6",
  calendar: "#8a5210",
  career: "#1a49c9",
};
