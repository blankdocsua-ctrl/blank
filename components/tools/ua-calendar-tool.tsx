"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { dateKey, formatDate, formatLongDate, formatNumber, makeUtcDate, monthGrid, monthName, monthStats, todayKey } from "@/lib/date-calc";
import { holidayName, holidayOn, holidaysInMonth, UA_CALENDAR_YEAR } from "@/lib/ua-calendar";
import { ToolShell } from "@/components/tools/tool-shell";
import { StatCard, ToolCopyButton, ToolField, ToolSelect } from "@/components/tools/tool-ui";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function UaCalendarTool() {
  const t = useTranslations("Tools");
  const locale = useLocale();
  const tool = getTool("ua-calendar")!;
  const now = new Date();
  const initialMonth = now.getFullYear() === UA_CALENDAR_YEAR ? now.getMonth() : 0;
  const [month, setMonth] = useState(initialMonth);
  const stats = monthStats(UA_CALENDAR_YEAR, month);
  const holidays = holidaysInMonth(UA_CALENDAR_YEAR, month);
  const cells = useMemo(() => monthGrid(UA_CALENDAR_YEAR, month), [month]);
  const today = todayKey();
  const title = monthName(UA_CALENDAR_YEAR, month, locale);
  const monthOptions = Array.from({ length: 12 }, (_, index) => ({
    value: String(index),
    label: formatDate(makeUtcDate(UA_CALENDAR_YEAR, index, 1), locale, { month: "long" }),
  }));
  const weekdays = Array.from({ length: 7 }, (_, index) => ({
    long: formatDate(makeUtcDate(2026, 0, 5 + index), locale, { weekday: "long" }),
    short: formatDate(makeUtcDate(2026, 0, 5 + index), locale, { weekday: "short" }),
  }));
  const copyValue = [
    title,
    `${t("common.workingDays")}: ${stats.working}`,
    `${t("common.weekends")}: ${stats.weekend}`,
    `${t("common.holidays")}: ${stats.holiday}`,
  ].join(" · ");

  function shiftMonth(delta: number) {
    setMonth((current) => (current + delta + 12) % 12);
  }

  function goToday() {
    const date = new Date();
    if (date.getFullYear() === UA_CALENDAR_YEAR) setMonth(date.getMonth());
  }

  return (
    <ToolShell
      tool={tool}
      controls={
        <>
          <ToolField label={t("common.month")} htmlFor="calendar-month">
            <ToolSelect id="calendar-month" value={String(month)} onChange={(value) => setMonth(Number(value))} options={monthOptions} label={t("common.month")} />
          </ToolField>
          <ToolField label={t("common.year")} htmlFor="calendar-year">
            <ToolSelect id="calendar-year" value={String(UA_CALENDAR_YEAR)} onChange={() => undefined} options={[{ value: String(UA_CALENDAR_YEAR), label: String(UA_CALENDAR_YEAR) }]} label={t("common.year")} />
          </ToolField>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="sm" className="h-9 gap-1" onClick={() => shiftMonth(-1)}>
              <ChevronLeft className="size-3.5" aria-hidden="true" /> {t("items.ua-calendar.previous")}
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-9 gap-1" onClick={() => shiftMonth(1)}>
              {t("items.ua-calendar.next")} <ChevronRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
          <Button type="button" size="sm" className="h-9 w-full gap-1.5" onClick={goToday}>
            <CalendarDays className="size-3.5" aria-hidden="true" /> {t("common.today")}
          </Button>
          <p className="text-[12px] leading-4 text-ink-muted">{t("common.calendarYearNote", { year: UA_CALENDAR_YEAR })}</p>
        </>
      }
      result={
        <div className="paper-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("common.result")}</p>
              <h2 className="mt-1 text-xl font-extrabold text-ink first-letter:uppercase">{title}</h2>
            </div>
            <ToolCopyButton value={copyValue} label={t("common.copy")} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <StatCard label={t("common.workingDays")} value={formatNumber(stats.working, locale)} tone="accent" />
            <StatCard label={t("common.weekends")} value={formatNumber(stats.weekend, locale)} />
            <StatCard label={t("common.holidays")} value={formatNumber(stats.holiday, locale)} />
          </div>
          <div className="mt-4 overflow-hidden rounded-md border border-border">
            <div className="grid grid-cols-7 bg-secondary/60">
              {weekdays.map((day) => (
                <div key={day.long} className="px-1 py-2 text-center text-[12px] font-extrabold uppercase tracking-[0.05em] text-ink-muted">
                  <span className="sm:hidden">{day.short.slice(0, 2)}</span>
                  <span className="hidden sm:inline">{day.short}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-border">
              {cells.map((cell, index) => {
                if (!cell) return <div key={`empty-${index}`} className="min-h-[52px] bg-card/50" />;
                const key = dateKey(cell.date);
                const holiday = holidayOn(key);
                const isToday = key === today;
                return (
                  <div
                    key={key}
                    aria-label={`${formatLongDate(cell.date, locale)}${holiday ? ` — ${holidayName(holiday, locale)}` : ""}`}
                    className={cn(
                      "min-h-[52px] p-1.5 text-[12px] font-bold transition-colors sm:p-2",
                      cell.kind === "holiday" && "bg-[color:var(--tool-soft)] text-[color:var(--tool-accent)]",
                      cell.kind === "weekend" && "bg-secondary/40 text-ink-muted",
                      cell.kind === "working" && "bg-card text-ink",
                      isToday && "relative z-10 ring-2 ring-inset ring-[color:var(--tool-accent)]",
                    )}
                  >
                    <span className={cn("inline-flex size-6 items-center justify-center rounded-full", isToday && "bg-[color:var(--tool-accent)] text-[color:var(--primary-foreground)]")}>{cell.date.getUTCDate()}</span>
                    {holiday ? <p className="mt-1 line-clamp-2 text-[12px] font-bold leading-3">{holidayName(holiday, locale)}</p> : null}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-[12px] font-bold text-ink-muted">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-card ring-1 ring-border" />{t("common.workingDays")}</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-secondary" />{t("common.weekends")}</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm bg-[color:var(--tool-accent)]" />{t("common.holidays")}</span>
          </div>
          <div className="mt-4 rounded-md border border-border bg-secondary/30 px-3 py-2.5">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">{t("items.ua-calendar.holidayList")}</p>
            {holidays.length ? (
              <ul className="mt-1.5 space-y-1 text-[12px] leading-5 text-ink-soft">
                {holidays.map((holiday) => (
                  <li key={holiday.date}><strong className="text-ink">{formatDate(new Date(`${holiday.date}T00:00:00Z`), locale, { day: "numeric", month: "long" })}</strong> — {holidayName(holiday, locale)}</li>
                ))}
              </ul>
            ) : <p className="mt-1 text-[12px] text-ink-muted">{t("common.none")}</p>}
          </div>
          <p className="mt-3 text-[12px] leading-4 text-ink-muted">{t("items.ua-calendar.hint")}</p>
        </div>
      }
    />
  );
}
