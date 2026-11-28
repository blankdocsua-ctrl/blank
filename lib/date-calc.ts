import { holidayOn, UA_HOLIDAY_KEYS } from "@/lib/ua-calendar";

export type DateParts = { year: number; month: number; day: number };

const DAY_MS = 86_400_000;

export function makeUtcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day));
}

export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = makeUtcDate(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date;
}

export function dateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function todayKey(): string {
  const now = new Date();
  return dateKey(makeUtcDate(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function addDays(date: Date, amount: number): Date {
  return new Date(date.getTime() + amount * DAY_MS);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function addMonthsClamped(date: Date, amount: number): Date {
  const targetMonth = date.getUTCMonth() + amount;
  const year = date.getUTCFullYear() + Math.floor(targetMonth / 12);
  const month = ((targetMonth % 12) + 12) % 12;
  const day = Math.min(date.getUTCDate(), daysInMonth(year, month));
  return makeUtcDate(year, month, day);
}

export function addYearsClamped(date: Date, amount: number): Date {
  return addMonthsClamped(date, amount * 12);
}

export function diffDays(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

export function isWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

export function isHoliday(date: Date): boolean {
  return UA_HOLIDAY_KEYS.has(dateKey(date));
}

export function isWorkingDay(date: Date): boolean {
  return !isWeekend(date) && !isHoliday(date);
}

export function isOpenDay(date: Date, considerHolidays = true): boolean {
  return !isWeekend(date) && !(considerHolidays && isHoliday(date));
}

export function workingDayAfter(date: Date, considerHolidays = true): Date {
  let cursor = addDays(date, 1);
  for (let guard = 0; guard < 370; guard += 1) {
    if (isOpenDay(cursor, considerHolidays)) return cursor;
    cursor = addDays(cursor, 1);
  }
  return cursor;
}

export function workingDayBefore(date: Date, considerHolidays = true): Date {
  let cursor = addDays(date, -1);
  for (let guard = 0; guard < 370; guard += 1) {
    if (isOpenDay(cursor, considerHolidays)) return cursor;
    cursor = addDays(cursor, -1);
  }
  return cursor;
}

export function addWorkingDays(
  date: Date,
  amount: number,
  direction: 1 | -1,
  considerHolidays = true,
): Date {
  let cursor = date;
  let left = Math.abs(amount);
  for (let guard = 0; left > 0 && guard < 30_000; guard += 1) {
    cursor = addDays(cursor, direction);
    if (isOpenDay(cursor, considerHolidays)) left -= 1;
  }
  return cursor;
}

export function countWorkingDays(
  start: Date,
  end: Date,
  includeStart: boolean,
  considerHolidays = true,
): number {
  if (end < start) return 0;
  let count = 0;
  let cursor = includeStart ? start : addDays(start, 1);
  for (let guard = 0; cursor <= end && guard < 200_000; guard += 1) {
    const closed = isWeekend(cursor) || (considerHolidays && isHoliday(cursor));
    if (!closed) count += 1;
    cursor = addDays(cursor, 1);
  }
  return count;
}

/** Переносить дату на найближчий робочий день у заданому напрямку. */
export function shiftToWorkingDay(date: Date, direction: 1 | -1): Date {
  let cursor = date;
  for (let guard = 0; guard < 370; guard += 1) {
    if (isWorkingDay(cursor)) return cursor;
    cursor = addDays(cursor, direction);
  }
  return cursor;
}

export function holidaysBetween(start: Date, end: Date): Date[] {
  if (end < start) return [];
  const result: Date[] = [];
  let cursor = start;
  for (let guard = 0; cursor <= end && guard < 100_000; guard += 1) {
    if (isHoliday(cursor)) result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

export type DifferenceBreakdown = {
  days: number;
  weeks: number;
  weekDays: number;
  months: number;
  monthDays: number;
};

export function differenceBreakdown(start: Date, end: Date): DifferenceBreakdown {
  const days = diffDays(start, end);
  const weeks = Math.floor(days / 7);
  const weekDays = days % 7;

  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  months = Math.max(0, months);
  const anchor = addMonthsClamped(start, months);
  const monthDays = Math.max(0, diffDays(anchor, end));
  return { days, weeks, weekDays, months, monthDays };
}

export type AgeBreakdown = { years: number; months: number; days: number; totalDays: number };

export function ageBreakdown(birth: Date, at: Date): AgeBreakdown | null {
  if (birth > at) return null;
  let years = at.getUTCFullYear() - birth.getUTCFullYear();
  let anchor = addYearsClamped(birth, years);
  if (anchor > at) {
    years -= 1;
    anchor = addYearsClamped(birth, years);
  }
  let months = 0;
  while (months < 12 && addMonthsClamped(anchor, months + 1) <= at) months += 1;
  const monthAnchor = addMonthsClamped(anchor, months);
  return { years, months, days: diffDays(monthAnchor, at), totalDays: diffDays(birth, at) };
}

export function birthdayInYear(birth: Date, year: number): Date {
  const month = birth.getUTCMonth();
  const day = Math.min(birth.getUTCDate(), daysInMonth(year, month));
  return makeUtcDate(year, month, day);
}

export function nextBirthday(birth: Date, at: Date): Date {
  let candidate = birthdayInYear(birth, at.getUTCFullYear());
  if (candidate < at) candidate = birthdayInYear(birth, at.getUTCFullYear() + 1);
  return candidate;
}

export type VacationResult = { lastDay: Date; returnDay: Date; countedDays: number };

/** Святкові дні не входять у тривалість відпустки, вихідні входять. */
export function vacationByDays(
  start: Date,
  calendarDays: number,
  considerHolidays = true,
): VacationResult {
  const target = Math.max(1, Math.floor(calendarDays));
  let cursor = start;
  let counted = 0;
  let lastDay = start;
  for (let guard = 0; counted < target && guard < 2000; guard += 1) {
    if (!(considerHolidays && isHoliday(cursor))) {
      counted += 1;
      lastDay = cursor;
    }
    if (counted < target) cursor = addDays(cursor, 1);
  }
  return {
    lastDay,
    returnDay: workingDayAfter(lastDay, considerHolidays),
    countedDays: counted,
  };
}

export function vacationByReturnDate(start: Date, returnDay: Date): { days: number; lastDay: Date } | null {
  if (returnDay <= start) return null;
  let days = 0;
  let cursor = start;
  while (cursor < returnDay) {
    if (!isHoliday(cursor)) days += 1;
    cursor = addDays(cursor, 1);
  }
  return { days, lastDay: addDays(returnDay, -1) };
}

export type DayKind = "working" | "weekend" | "holiday";

export function dayKind(date: Date): DayKind {
  if (isHoliday(date)) return "holiday";
  if (isWeekend(date)) return "weekend";
  return "working";
}

export type MonthStats = { working: number; weekend: number; holiday: number; total: number };

export function monthStats(year: number, month: number): MonthStats {
  const total = daysInMonth(year, month);
  const stats: MonthStats = { working: 0, weekend: 0, holiday: 0, total };
  for (let day = 1; day <= total; day += 1) {
    stats[dayKind(makeUtcDate(year, month, day))] += 1;
  }
  return stats;
}

export type MonthCell = { date: Date; kind: DayKind; holidayNameKey?: string } | null;

/** Сітка тижня з понеділка: 6 рядків по 7 клітинок. */
export function monthGrid(year: number, month: number): MonthCell[] {
  const first = makeUtcDate(year, month, 1);
  const offset = (first.getUTCDay() + 6) % 7;
  const total = daysInMonth(year, month);
  const cells: MonthCell[] = [];
  for (let index = 0; index < offset; index += 1) cells.push(null);
  for (let day = 1; day <= total; day += 1) {
    const date = makeUtcDate(year, month, day);
    cells.push({ date, kind: dayKind(date), holidayNameKey: holidayOn(dateKey(date))?.date });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  while (cells.length < 42) cells.push(null);
  return cells;
}

export function formatDate(date: Date, locale: string, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(date);
}

export function formatLongDate(date: Date, locale: string): string {
  return formatDate(date, locale, { day: "numeric", month: "long", year: "numeric" });
}

export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatWeekday(date: Date, locale: string): string {
  return formatDate(date, locale, { weekday: "long" });
}

export function monthName(year: number, month: number, locale: string): string {
  return formatDate(makeUtcDate(year, month, 1), locale, { month: "long", year: "numeric" });
}
