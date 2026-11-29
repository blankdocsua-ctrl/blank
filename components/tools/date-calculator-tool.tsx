"use client";

import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { Cake, CalendarPlus, CalendarRange, Palmtree, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/tools/tool-shell";
import { ResultHero, StatCard, ToolCopyButton, ToolDateInput, ToolError, ToolField, ToolSelect, ToolStepper, ToolSwitch } from "@/components/tools/tool-ui";
import {
  addDays,
  addMonthsClamped,
  addWorkingDays,
  addYearsClamped,
  ageBreakdown,
  countWorkingDays,
  dateKey,
  diffDays,
  differenceBreakdown,
  formatLongDate,
  formatNumber,
  formatWeekday,
  isOpenDay,
  nextBirthday,
  parseIsoDate,
  todayKey,
  vacationByDays,
  workingDayBefore,
} from "@/lib/date-calc";
import { getTool, type DateToolSlug } from "@/lib/tools";
import { cn } from "@/lib/utils";

type Mode = "difference" | "add" | "vacation" | "age";
type Unit = "days" | "weeks" | "months" | "years";

type CalcState = {
  differenceStart: string;
  differenceEnd: string;
  addStart: string;
  addAmount: string;
  addUnit: Unit;
  addDirection: "forward" | "back";
  vacationStart: string;
  vacationDays: string;
  birthDate: string;
  ageDate: string;
  includeStart: boolean;
  workdaysOnly: boolean;
  considerHolidays: boolean;
};

const STORAGE_KEY = "blank:datecalc:v1";

const MODES: { mode: Mode; slug: DateToolSlug; icon: ComponentType<{ className?: string }> }[] = [
  { mode: "difference", slug: "days-between", icon: CalendarRange },
  { mode: "add", slug: "date-plus", icon: CalendarPlus },
  { mode: "vacation", slug: "vacation-calc", icon: Palmtree },
  { mode: "age", slug: "age", icon: Cake },
];

const EXAMPLES: Record<Mode, Partial<CalcState>> = {
  difference: { differenceStart: "2026-01-15", differenceEnd: "2026-03-10", includeStart: false, workdaysOnly: false },
  add: { addStart: "2026-01-31", addAmount: "1", addUnit: "months", addDirection: "forward", workdaysOnly: false },
  vacation: { vacationStart: "2026-08-24", vacationDays: "14", considerHolidays: true },
  age: { birthDate: "1990-05-17", ageDate: "2026-11-26" },
};

function initialState(): CalcState {
  const today = todayKey();
  const parsed = parseIsoDate(today) ?? new Date();
  return {
    differenceStart: today,
    differenceEnd: dateKey(addDays(parsed, 14)),
    addStart: today,
    addAmount: "14",
    addUnit: "days",
    addDirection: "forward",
    vacationStart: dateKey(addDays(parsed, 30)),
    vacationDays: "14",
    birthDate: "1990-05-17",
    ageDate: today,
    includeStart: false,
    workdaysOnly: false,
    considerHolidays: true,
  };
}

function readStored(): CalcState {
  const base = initialState();
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const next = { ...base };
    for (const key of [
      "differenceStart",
      "differenceEnd",
      "addStart",
      "addAmount",
      "vacationStart",
      "vacationDays",
      "birthDate",
      "ageDate",
    ] as const) {
      if (typeof parsed[key] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed[key])) next[key] = parsed[key];
    }
    if (["days", "weeks", "months", "years"].includes(String(parsed.addUnit))) next.addUnit = parsed.addUnit as Unit;
    if (parsed.addDirection === "back" || parsed.addDirection === "forward") next.addDirection = parsed.addDirection;
    for (const key of ["includeStart", "workdaysOnly", "considerHolidays"] as const) {
      if (typeof parsed[key] === "boolean") next[key] = parsed[key];
    }
    return next;
  } catch {
    return base;
  }
}

function shiftOpen(date: Date, considerHolidays: boolean, direction: 1 | -1): Date {
  let cursor = date;
  for (let guard = 0; guard < 370; guard += 1) {
    if (isOpenDay(cursor, considerHolidays)) return cursor;
    cursor = addDays(cursor, direction);
  }
  return cursor;
}

export function DateCalculator({ mode }: { mode: Mode }) {
  const t = useTranslations("DateCalc");
  const locale = useLocale();
  const tool = getTool(MODES.find((item) => item.mode === mode)!.slug)!;
  const [state, setState] = useState<CalcState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const router = useRouter();

  // Стан спільний для чотирьох SEO-сторінок, але не потрапляє в чернетки.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setState(readStored());
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Приватний режим може заборонити sessionStorage — калькулятор працює далі.
    }
  }, [hydrated, state]);

  const update = <K extends keyof CalcState>(key: K, value: CalcState[K]) => {
    setState((current) => ({ ...current, [key]: value }));
  };

  function switchMode(next: Mode) {
    if (next === mode) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Навігація не має залежати від доступності сховища.
    }
    const target = MODES.find((item) => item.mode === next)!;
    router.push(`/tools/${target.slug}`);
  }

  const startDate = parseIsoDate(state.differenceStart);
  const endDate = parseIsoDate(state.differenceEnd);
  const diff = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return null;
    const base = differenceBreakdown(startDate, endDate);
    const days = state.includeStart ? base.days + 1 : base.days;
    const workdays = countWorkingDays(startDate, endDate, state.includeStart, state.considerHolidays);
    return { base, days, workdays };
  }, [startDate, endDate, state.includeStart, state.considerHolidays]);

  const addBase = parseIsoDate(state.addStart);
  const addAmount = Math.max(0, Math.floor(Number(state.addAmount) || 0));
  const addResult = useMemo(() => {
    if (!addBase || addAmount <= 0) return null;
    const direction = state.addDirection === "back" ? -1 : 1;
    let result: Date;
    if (state.addUnit === "days" && state.workdaysOnly) {
      result = addWorkingDays(addBase, addAmount, direction, state.considerHolidays);
    } else {
      const amount = addAmount * direction;
      result =
        state.addUnit === "days"
          ? addDays(addBase, amount)
          : state.addUnit === "weeks"
            ? addDays(addBase, amount * 7)
            : state.addUnit === "months"
              ? addMonthsClamped(addBase, amount)
              : addYearsClamped(addBase, amount);
      if (state.workdaysOnly) result = shiftOpen(result, state.considerHolidays, direction);
    }
    return { date: result, direction };
  }, [addBase, addAmount, state.addDirection, state.addUnit, state.workdaysOnly, state.considerHolidays]);

  const vacationStart = parseIsoDate(state.vacationStart);
  const vacationDays = Math.max(1, Math.floor(Number(state.vacationDays) || 0));
  const vacation = vacationStart
    ? vacationByDays(vacationStart, vacationDays, state.considerHolidays)
    : null;
  const workUntil = vacationStart
    ? workingDayBefore(vacationStart, state.considerHolidays)
    : null;

  const birth = parseIsoDate(state.birthDate);
  const ageAt = parseIsoDate(state.ageDate);
  const age = birth && ageAt && ageAt >= birth ? ageBreakdown(birth, ageAt) : null;
  const birthday = birth && ageAt ? nextBirthday(birth, ageAt) : null;
  const daysToBirthday = birthday && ageAt ? diffDays(ageAt, birthday) : 0;

  const unitLabel = t(`units.${state.addUnit}`);
  const example = t(`examples.${mode}`);

  function fillExample() {
    setState((current) => ({ ...current, ...EXAMPLES[mode] }));
  }

  const switcher = (
    <div role="group" aria-label={t("modeLabel")} className="grid grid-cols-4 gap-1">
      {MODES.map((item) => {
        const Icon = item.icon;
        const active = item.mode === mode;
        return (
          <button
            key={item.mode}
            type="button"
            onClick={() => switchMode(item.mode)}
            aria-pressed={active}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-1.5 py-2 text-micro font-extrabold transition-colors sm:text-caption",
              active
                ? "bg-[color:var(--tool-accent)] text-white shadow-soft"
                : "text-ink-soft hover:bg-card hover:text-ink",
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t(`modes.${item.mode}`)}</span>
          </button>
        );
      })}
    </div>
  );

  const controls = (
    <>
      <div className="rounded-md border border-[color:var(--tool-border)] bg-[color:var(--tool-soft)] p-3">
        <p className="text-micro font-extrabold uppercase tracking-[0.1em] text-[color:var(--tool-accent)]">{t("exampleLabel")}</p>
        <p className="mt-1 text-caption leading-hint text-ink-soft">{example}</p>
        <Button type="button" variant="outline" size="sm" className="mt-2 h-8 w-full gap-1.5 bg-card text-micro" onClick={fillExample}>
          <Sparkles className="size-3" aria-hidden="true" />
          {t("fillExample")}
        </Button>
      </div>

      {mode === "difference" && (
        <>
          <ToolField label={t("startDate")} htmlFor="datecalc-diff-start">
            <ToolDateInput id="datecalc-diff-start" value={state.differenceStart} onChange={(value) => update("differenceStart", value)} />
          </ToolField>
          <ToolField label={t("endDate")} htmlFor="datecalc-diff-end">
            <ToolDateInput id="datecalc-diff-end" value={state.differenceEnd} onChange={(value) => update("differenceEnd", value)} />
          </ToolField>
          <div className="space-y-2">
            <ToolSwitch checked={state.includeStart} onChange={(value) => update("includeStart", value)} label={t("includeStart")} />
            <ToolSwitch checked={state.workdaysOnly} onChange={(value) => update("workdaysOnly", value)} label={t("workdaysOnly")} />
            <ToolSwitch checked={state.considerHolidays} onChange={(value) => update("considerHolidays", value)} label={t("considerHolidays")} />
          </div>
        </>
      )}

      {mode === "add" && (
        <>
          <ToolField label={t("startDate")} htmlFor="datecalc-add-start">
            <ToolDateInput id="datecalc-add-start" value={state.addStart} onChange={(value) => update("addStart", value)} />
          </ToolField>
          <ToolField label={t("amount")} htmlFor="datecalc-add-amount">
            <ToolStepper label={t("amount")} value={addAmount} min={1} max={10000} onChange={(value) => update("addAmount", String(value))} />
          </ToolField>
          <ToolField label={t("unit")} htmlFor="datecalc-add-unit">
            <ToolSelect
              id="datecalc-add-unit"
              value={state.addUnit}
              onChange={(value) => update("addUnit", value as Unit)}
              label={t("unit")}
              options={[
                { value: "days", label: t("units.days") },
                { value: "weeks", label: t("units.weeks") },
                { value: "months", label: t("units.months") },
                { value: "years", label: t("units.years") },
              ]}
            />
          </ToolField>
          <ToolField label={t("direction")} htmlFor="datecalc-add-direction">
            <ToolSelect
              id="datecalc-add-direction"
              value={state.addDirection}
              onChange={(value) => update("addDirection", value as "forward" | "back")}
              label={t("direction")}
              options={[
                { value: "forward", label: t("forward") },
                { value: "back", label: t("back") },
              ]}
            />
          </ToolField>
          <div className="space-y-2">
            <ToolSwitch checked={state.workdaysOnly} onChange={(value) => update("workdaysOnly", value)} label={t("workdaysOnly")} />
            {state.workdaysOnly && (
              <ToolSwitch checked={state.considerHolidays} onChange={(value) => update("considerHolidays", value)} label={t("considerHolidays")} />
            )}
          </div>
        </>
      )}

      {mode === "vacation" && (
        <>
          <ToolField label={t("vacationStart")} htmlFor="datecalc-vacation-start">
            <ToolDateInput id="datecalc-vacation-start" value={state.vacationStart} onChange={(value) => update("vacationStart", value)} />
          </ToolField>
          <ToolField label={t("vacationDays")} htmlFor="datecalc-vacation-days">
            <ToolStepper label={t("vacationDays")} value={vacationDays} min={1} max={365} onChange={(value) => update("vacationDays", String(value))} />
          </ToolField>
          <ToolSwitch checked={state.considerHolidays} onChange={(value) => update("considerHolidays", value)} label={t("considerHolidays")} />
        </>
      )}

      {mode === "age" && (
        <>
          <ToolField label={t("birthDate")} htmlFor="datecalc-birth">
            <ToolDateInput id="datecalc-birth" value={state.birthDate} onChange={(value) => update("birthDate", value)} max={todayKey()} />
          </ToolField>
          <ToolField label={t("ageDate")} htmlFor="datecalc-age-date">
            <ToolDateInput id="datecalc-age-date" value={state.ageDate} onChange={(value) => update("ageDate", value)} />
          </ToolField>
        </>
      )}
    </>
  );

  let result: ReactNode;
  if (mode === "difference") {
    result = (
      <div className="paper-panel p-4 sm:p-5">
        <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("result")}</p>
        {!diff ? (
          <div className="mt-3"><ToolError>{t("invalidRange")}</ToolError></div>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
              <ResultHero label={state.workdaysOnly ? t("workdays") : t("calendarDays")} value={`${formatNumber(state.workdaysOnly ? diff.workdays : diff.days, locale)} ${t("dayShort")}`} hint={t("breakdown", { months: diff.base.months, days: diff.base.monthDays })} />
              <ToolCopyButton value={String(state.workdaysOnly ? diff.workdays : diff.days)} label={t("copyDays")} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <StatCard label={t("weeks")} value={formatNumber(Math.floor((state.workdaysOnly ? diff.workdays : diff.days) / 7), locale)} />
              <StatCard label={t("months")} value={formatNumber(diff.base.months, locale)} />
              <StatCard label={t("workingDays")} value={formatNumber(diff.workdays, locale)} tone="accent" />
            </div>
            <p className="mt-3 text-caption leading-hint text-ink-muted">{t("differenceHint")}</p>
          </>
        )}
      </div>
    );
  } else if (mode === "add") {
    result = (
      <div className="paper-panel p-4 sm:p-5">
        <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("resultDate")}</p>
        {!addResult ? (
          <div className="mt-3"><ToolError>{t("invalidAmount")}</ToolError></div>
        ) : (
          <>
            <div className="mt-3"><ResultHero label={t("resultDate")} value={formatLongDate(addResult.date, locale)} hint={formatWeekday(addResult.date, locale)} /></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <StatCard label={t("operation")} value={`${addResult.direction > 0 ? "+" : "−"}${formatNumber(addAmount, locale)} ${unitLabel}`} tone="accent" />
              <StatCard label={t("weekday")} value={formatWeekday(addResult.date, locale)} />
            </div>
            <p className="mt-3 text-caption leading-hint text-ink-muted">{state.workdaysOnly ? t("workingHint") : t("addHint")}</p>
          </>
        )}
      </div>
    );
  } else if (mode === "vacation") {
    result = (
      <div className="paper-panel p-4 sm:p-5">
        <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("vacationResult")}</p>
        {!vacation ? (
          <div className="mt-3"><ToolError>{t("invalidStart")}</ToolError></div>
        ) : (
          <>
            <div className="mt-3"><ResultHero label={t("vacationLast")} value={formatLongDate(vacation.lastDay, locale)} hint={formatWeekday(vacation.lastDay, locale)} /></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <StatCard label={t("vacationReturn")} value={formatLongDate(vacation.returnDay, locale)} tone="accent" />
              <StatCard label={t("vacationWorkUntil")} value={workUntil ? formatLongDate(workUntil, locale) : "—"} />
              <StatCard label={t("vacationCounted")} value={formatNumber(vacation.countedDays, locale)} />
              <StatCard label={t("calendarDays")} value={formatNumber(vacationDays, locale)} />
            </div>
            <p className="mt-3 text-caption leading-hint text-ink-muted">{state.considerHolidays ? t("vacationHint") : t("vacationNoHolidaysHint")}</p>
          </>
        )}
      </div>
    );
  } else {
    result = (
      <div className="paper-panel p-4 sm:p-5">
        <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("ageResult")}</p>
        {!age || !birthday ? (
          <div className="mt-3"><ToolError>{t("invalidBirth")}</ToolError></div>
        ) : (
          <>
            <div className="mt-3"><ResultHero label={t("age")} value={`${formatNumber(age.years, locale)} ${t("yearsShort")}`} hint={t("ageBreakdown", { months: age.months, days: age.days })} /></div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <StatCard label={t("ageMonths")} value={formatNumber(age.months, locale)} />
              <StatCard label={t("ageDays")} value={formatNumber(age.days, locale)} />
              <StatCard label={t("totalDays")} value={formatNumber(age.totalDays, locale)} tone="accent" />
            </div>
            <div className="mt-3 rounded-md border border-border bg-secondary/40 px-3 py-2.5">
              <p className="text-micro font-bold uppercase tracking-[0.08em] text-ink-muted">{t("nextBirthday")}</p>
              <p className="mt-1 text-caption font-extrabold text-ink">{formatLongDate(birthday, locale)}</p>
              <p className="mt-0.5 text-caption text-ink-soft">{t("daysUntil", { days: formatNumber(daysToBirthday, locale) })}</p>
            </div>
            <p className="mt-3 text-caption leading-hint text-ink-muted">{t("ageHint")}</p>
          </>
        )}
      </div>
    );
  }

  return <ToolShell tool={tool} switcher={switcher} controls={controls} result={result} />;
}

export function DaysBetweenTool() {
  return <DateCalculator mode="difference" />;
}
export function DatePlusTool() {
  return <DateCalculator mode="add" />;
}
export function VacationCalcTool() {
  return <DateCalculator mode="vacation" />;
}
export function AgeTool() {
  return <DateCalculator mode="age" />;
}
