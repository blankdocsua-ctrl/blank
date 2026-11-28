export type DraftKind = "document" | "resume" | "letter" | "invoice";

export type DraftRecord = {
  id: string;
  kind: DraftKind;
  title: string;
  updatedAt: string;
  createdAt: string;
  /** Назву змінив користувач — автозбереження її не перезаписує. */
  customTitle?: boolean;
  data: unknown;
};

export const DRAFTS_KEY = "blank:drafts:v2";
export const DRAFTS_EVENT = "blank:drafts:changed";

export function documentDraftId(slug: string): string {
  return `doc:${slug}`;
}

function isRecord(value: unknown): value is DraftRecord {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<DraftRecord>;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.updatedAt === "string" &&
    (item.kind === "document" || item.kind === "resume" || item.kind === "letter" || item.kind === "invoice")
  );
}

export function readDrafts(): DraftRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRecord).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

function notify(): void {
  window.dispatchEvent(new Event(DRAFTS_EVENT));
}

function persist(records: DraftRecord[]): void {
  try {
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(records));
    notify();
  } catch {
    // Переповнений localStorage не повинен ламати редагування.
  }
}

export function getDraft(id: string): DraftRecord | undefined {
  return readDrafts().find((draft) => draft.id === id);
}

export type SaveDraftInput = {
  id: string;
  kind: DraftKind;
  title: string;
  data: unknown;
  customTitle?: boolean;
};

/** Створює або оновлює чернетку. Повертає актуальний запис. */
export function saveDraft(input: SaveDraftInput): DraftRecord | null {
  if (typeof window === "undefined") return null;
  const records = readDrafts();
  const now = new Date().toISOString();
  const index = records.findIndex((draft) => draft.id === input.id);
  const previous = index >= 0 ? records[index] : undefined;
  const next: DraftRecord = {
    id: input.id,
    kind: input.kind,
    title: previous?.customTitle ? previous.title : input.title,
    customTitle: previous?.customTitle ?? input.customTitle ?? false,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    data: input.data,
  };
  if (index >= 0) records[index] = next;
  else records.push(next);
  persist(records);
  return next;
}

export function renameDraft(id: string, title: string): void {
  const clean = title.trim().slice(0, 120);
  if (!clean) return;
  const records = readDrafts();
  const index = records.findIndex((draft) => draft.id === id);
  if (index < 0) return;
  records[index] = { ...records[index], title: clean, customTitle: true, updatedAt: new Date().toISOString() };
  persist(records);
}

export function removeDraft(id: string): DraftRecord | undefined {
  const records = readDrafts();
  const removed = records.find((draft) => draft.id === id);
  if (!removed) return undefined;
  persist(records.filter((draft) => draft.id !== id));
  return removed;
}

export function restoreDraft(record: DraftRecord): void {
  const records = readDrafts().filter((draft) => draft.id !== record.id);
  records.push(record);
  persist(records);
}

export function clearDrafts(): DraftRecord[] {
  const records = readDrafts();
  persist([]);
  return records;
}

export function restoreDrafts(records: DraftRecord[]): void {
  if (records.length > 0) persist(records);
}

/** Приблизний обсяг чернеток у байтах UTF-8. */
export function draftsBytes(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY) ?? "";
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

export function draftHref(draft: DraftRecord): string {
  if (draft.kind === "document") {
    const data = draft.data as { slug?: string } | null;
    return `/documents/${data?.slug ?? ""}?draft=${encodeURIComponent(draft.id)}`;
  }
  if (draft.kind === "resume") return `/tools/resume?draft=${encodeURIComponent(draft.id)}`;
  if (draft.kind === "letter") return `/tools/resume?tab=letter&draft=${encodeURIComponent(draft.id)}`;
  return `/tools/invoice?draft=${encodeURIComponent(draft.id)}`;
}
