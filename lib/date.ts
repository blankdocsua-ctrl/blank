const MONTHS_GENITIVE = [
  "січня", "лютого", "березня", "квітня", "травня", "червня",
  "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
];

/** Перевіряє реальну ISO-дату (YYYY-MM-DD). */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

/** ISO-дата → 26 листопада 2026 р. */
export function formatUADate(value: string): string {
  if (!isValidIsoDate(value)) return "____ ________ 20__ р.";
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${MONTHS_GENITIVE[month - 1]} ${year} р.`;
}

/** Кількість днів від однієї ISO-дати до іншої (без урахування часу й таймзони). */
export function daysBetweenIso(from: string, to: string): number | null {
  if (!isValidIsoDate(from) || !isValidIsoDate(to)) return null;
  const start = Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)) - 1, Number(from.slice(8, 10)));
  const end = Date.UTC(Number(to.slice(0, 4)), Number(to.slice(5, 7)) - 1, Number(to.slice(8, 10)));
  return Math.round((end - start) / 86_400_000);
}

/** Кількість календарних днів у проміжку включно з обома датами. */
export function inclusiveDays(from: string, to: string): number | null {
  const span = daysBetweenIso(from, to);
  return span === null ? null : span + 1;
}

/** ISO-дата для назви файлу. */
export function fileNameDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
