import type { StatsRow } from "./types";

function cell(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// Експорт лише знеособлених агрегатів: без полів форм, чернеток чи ідентифікаторів.
export function rowsToCsv(rows: StatsRow[]): string {
  const header = ["date", "path", "country", "device", "browser", "os", "referer", "views", "visits"];
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(
      [row.date, row.path, row.country, row.device, row.browser, row.os, row.referer, row.views, row.visits]
        .map(cell)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}`;
}

export function downloadCsv(rows: StatsRow[], from: string, to: string): void {
  const blob = new Blob([rowsToCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `blank-analytics-${from}-${to}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
