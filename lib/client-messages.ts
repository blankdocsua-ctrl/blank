import { INDEX_TOOLS, isDateTool, relatedTools, toolCardKey } from "@/lib/tools";

type Messages = Record<string, unknown>;

/**
 * Глобальний клієнтський набір — лише те, що справді потрібно шапці.
 * Решта перекладів передається точково на конкретній сторінці.
 */
export function globalClientMessages(messages: Messages): Messages {
  return {
    Nav: messages.Nav,
    Theme: messages.Theme,
    Language: messages.Language,
    // Кнопка «Поділитись» на сторінці документа стоїть поза локальним провайдером.
    Share: messages.Share,
  };
}

/** Герой-картка потребує лише десяти підписів, а не всього розділу Home. */
export function heroMessages(messages: Messages): Messages {
  const home = (messages.Home ?? {}) as Record<string, unknown>;
  return { Home: { preview: home.preview } };
}

/** Лише поточний документ: інші шаблони не потрапляють у HTML сторінки. */
export function documentPageMessages(messages: Messages, slug: string): Messages {
  const docs = (messages.Docs ?? {}) as Record<string, Record<string, unknown>>;
  const doc = docs[slug];
  // Форма та прев'ю не читають SEO-тексти й довідку — лише поля, підказки та примітки.
  const compact = doc
    ? {
        fields: doc.fields,
        hints: doc.hints,
        options: doc.options,
        caveats: doc.caveats,
        nextSteps: doc.nextSteps,
      }
    : {};
  return {
    Workspace: messages.Workspace,
    Preview: messages.Preview,
    Form: messages.Form,
    Share: messages.Share,
    Docs: doc ? { [slug]: compact } : {},
  };
}

/** Індекс інструментів: вісім карток, без повних довідок і прикладів. */
export function toolIndexMessages(messages: Messages): Messages {
  const tools = (messages.Tools ?? {}) as Record<string, unknown>;
  const allItems = (tools.items ?? {}) as Record<string, Record<string, unknown>>;
  const items: Record<string, unknown> = {};
  for (const tool of INDEX_TOOLS) {
    const key = toolCardKey(tool.slug);
    const item = allItems[key] ?? allItems[tool.slug] ?? {};
    items[key] = { title: item.title, short: item.short };
  }
  return { Tools: { ...tools, items } };
}

/** Сторінка інструмента: поточний пункт, «схожі» та потрібний робочий простір. */
export function toolPageMessages(messages: Messages, slug: string): Messages {
  const tools = (messages.Tools ?? {}) as Record<string, unknown>;
  const allItems = (tools.items ?? {}) as Record<string, Record<string, unknown>>;
  const keys = new Set<string>([slug, toolCardKey(slug), "date-calculator"]);
  for (const related of relatedTools(slug)) {
    keys.add(related.slug);
    keys.add(toolCardKey(related.slug));
  }
  const items: Record<string, unknown> = {};
  for (const key of keys) {
    if (allItems[key]) items[key] = allItems[key];
  }

  const picked: Messages = { Tools: { ...tools, items }, Share: messages.Share };
  if (isDateTool(slug)) picked.DateCalc = messages.DateCalc;
  if (slug === "resume") picked.Resume = messages.Resume;
  if (slug === "invoice") picked.Invoice = messages.Invoice;
  return picked;
}

/** Підмножина повідомлень для конкретної клієнтської сторінки. */
export function pickMessages(messages: Messages, namespaces: string[]): Messages {
  const picked: Messages = {};
  for (const namespace of namespaces) {
    if (namespace in messages) picked[namespace] = messages[namespace];
  }
  return picked;
}
