"use client";

import { useEffect, useState } from "react";
import { CalendarDays, LockKeyhole, PenLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatUADate } from "@/lib/date";

type Scenario = {
  start: string;
  end: string;
  days: number;
  year: string;
};

/*
  Жива картка документа в герої: заява на щорічну відпустку.
  Показує те, що вміє форма — підстановку дат, автопідрахунок днів і підпис.
  Жодних сум, гривень чи слова «борг».
  Анімація — лише прозорість і ширина лінії: текст не масштабується,
  не змінює товщину й не розмивається.
*/
const SCENARIOS: Scenario[] = [
  { start: "2027-06-12", end: "2027-06-25", days: 14, year: "2026–2027" },
  { start: "2027-08-03", end: "2027-08-09", days: 7, year: "2027–2028" },
  { start: "2027-09-06", end: "2027-09-29", days: 24, year: "2027–2028" },
];

export function HeroPreview() {
  const t = useTranslations("Home.preview");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % SCENARIOS.length);
    }, 6800);
    return () => window.clearInterval(timer);
  }, []);

  const scenario = SCENARIOS[index];

  return (
    <div className="hero-typography relative mx-auto w-full max-w-[430px] lg:max-w-none" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[28px] bg-[radial-gradient(circle_at_60%_20%,var(--card),transparent_62%)]" />

      {/* Стіс паперу під верхнім аркушем — відчуття стосу, а не однієї картинки. */}
      <div className="absolute inset-x-6 -bottom-2.5 top-10 -z-10 rotate-[2deg] rounded-lg border border-border bg-secondary/80" />
      <div className="absolute inset-x-9 -bottom-1 top-12 -z-20 rotate-[-1deg] rounded-lg border border-border/70 bg-secondary/50" />

      <div className="relative -rotate-[0.6deg] overflow-hidden rounded-xl border border-border bg-card shadow-paper">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/60 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-border" />
            <span className="size-1.5 rounded-full bg-input" />
            <span className="size-1.5 rounded-full bg-secondary" />
          </div>
          <span className="inline-flex items-center gap-1 text-[12px] font-extrabold uppercase tracking-[0.14em] text-ink-muted">
            <LockKeyhole className="size-2.5" aria-hidden="true" />
            {t("badge")}
          </span>
        </div>

        <div className="px-6 pb-6 pt-5 sm:px-8 sm:pb-6 sm:pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-work-soft text-work">
                <PenLine className="size-4" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-ink-muted">
                  Бланк · A4
                </p>
                <p className="mt-0.5 text-[12px] text-ink-muted">{t("formats")}</p>
              </div>
            </div>
            <span className="rounded-full border border-border bg-paper px-2 py-1 text-[12px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">
              {t("example")}
            </span>
          </div>

          <div key={index} className="hero-doc-content">
            <div className="mt-5 text-right font-document text-[12px] leading-[1.4] text-ink-soft">
              <p className="hero-doc-line">Керівнику ТОВ «Лінія Росту»</p>
              <p className="hero-doc-line">Гриценку І. М.</p>
              <p className="hero-doc-line">від Коваленко О. П.</p>
            </div>

            <p className="mt-4 text-center font-document text-[17px] font-bold tracking-[0.09em] text-ink">
              {t("title")}
            </p>

            <p className="hero-doc-line mt-3 font-document text-[12px] leading-[1.55] text-ink">
              Прошу надати мені щорічну основну відпустку за робочий рік {scenario.year}{" "}
              тривалістю{" "}
              <span className="whitespace-nowrap rounded-[3px] bg-work-soft px-1 font-bold tabular-nums text-work">
                {scenario.days} календарних днів
              </span>{" "}
              з{" "}
              <span className="whitespace-nowrap rounded-[3px] bg-work-soft px-1 font-bold text-work">
                {formatUADate(scenario.start)}
              </span>{" "}
              по{" "}
              <span className="whitespace-nowrap rounded-[3px] bg-work-soft px-1 font-bold text-work">
                {formatUADate(scenario.end)}
              </span>
              .
            </p>

            <div className="hero-doc-days mt-4 rounded-lg border border-border bg-paper/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.13em] text-ink-muted">
                  <CalendarDays className="size-3 text-work" aria-hidden="true" />
                  {t("autoCount")}
                </span>
                <span className="font-document text-[13px] font-bold tabular-nums text-ink">
                  {scenario.days} {t("daysShort")}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="font-document text-[12px] tabular-nums text-ink-soft">
                  {scenario.start.slice(8, 10)}.{scenario.start.slice(5, 7)}
                </span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <span className="hero-doc-progress absolute inset-y-0 left-0 rounded-full bg-work" />
                </span>
                <span className="font-document text-[12px] tabular-nums text-ink-soft">
                  {scenario.end.slice(8, 10)}.{scenario.end.slice(5, 7)}
                </span>
              </div>
            </div>

            <div className="hero-doc-sign mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-document text-[12px] text-ink-muted">{t("signedBy")}</p>
                <p className="mt-1 font-document text-[12px] font-bold text-ink">Коваленко О. П.</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="hero-doc-rule h-px w-24 bg-ink-muted/70" />
                  <span className="font-document text-[12px] text-ink-muted">{t("signature")}</span>
                </div>
              </div>
              <span className="rounded-sm border border-work-border bg-work-soft px-1.5 py-0.5 text-[12px] font-extrabold uppercase tracking-wide text-work">
                A4
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface/60 px-4 py-2.5 text-[12px] font-bold text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-40 motion-reduce:hidden" />
              <span className="relative inline-flex size-1.5 rounded-full bg-success" />
            </span>
            {t("secure")}
          </span>
          <span>{t("servers")}</span>
        </div>
      </div>
    </div>
  );
}
