"use client";

import { useEffect, useState } from "react";
import { LockKeyhole, PenLine } from "lucide-react";
import { useTranslations } from "next-intl";

const WORDS = "двадцять п'ять тисяч гривень 00 копійок";

/*
  Жива «картка документа» в герої.
  Рух: сума прописом набирається друкарською машинкою раз на кілька секунд.
  Від reduced-motion — одразу повний текст без мерехтіння.
*/
export function HeroPreview() {
  const t = useTranslations("Home.preview");
  const [typed, setTyped] = useState(WORDS);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      let index = 0;
      setTyped("");
      const typeNext = () => {
        if (cancelled) return;
        index += 1;
        setTyped(WORDS.slice(0, index));
        if (index < WORDS.length) {
          timer = setTimeout(typeNext, 48);
        } else {
          timer = setTimeout(run, 5600);
        }
      };
      timer = setTimeout(typeNext, 420);
    };

    run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[430px] lg:max-w-none" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[28px] bg-[radial-gradient(circle_at_60%_20%,var(--card),transparent_62%)]" />

      {/* «Стіс» паперу під верхнім аркушем — дає відчуття стосу, а не однієї картинки. */}
      <div className="absolute inset-x-6 -bottom-2.5 top-10 -z-10 rotate-[2deg] rounded-lg border border-border bg-secondary/80" />
      <div className="absolute inset-x-9 -bottom-1 top-12 -z-20 rotate-[-1deg] rounded-lg border border-border/70 bg-secondary/50" />

      <div className="relative -rotate-[0.6deg] overflow-hidden rounded-xl border border-border bg-card shadow-paper">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/60 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-border" />
            <span className="size-1.5 rounded-full bg-input" />
            <span className="size-1.5 rounded-full bg-secondary" />
          </div>
          <span className="inline-flex items-center gap-1 text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-ink-muted">
            <LockKeyhole className="size-2.5" aria-hidden="true" />
            {t("badge")}
          </span>
        </div>

        <div className="px-6 pb-6 pt-5 sm:px-8 sm:pb-6 sm:pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-lg bg-finance-soft text-finance">
                <PenLine className="size-4" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-ink-muted">
                  Бланк · PDF
                </p>
                <p className="mt-0.5 text-[9.5px] text-ink-muted">A4 · 20 mm</p>
              </div>
            </div>
            <span className="rounded-full border border-border bg-paper px-2 py-1 text-[7.5px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">
              {t("formats")}
            </span>
          </div>

          <div className="mt-5 text-center">
            <p className="font-document text-[18px] font-bold tracking-[0.08em] text-ink">РОЗПИСКА</p>
            <p className="mt-1 font-document text-[9.5px] text-ink-muted">м. Київ, 26 листопада 2026 р.</p>
          </div>

          <div className="mt-4 space-y-[7px]">
            <div className="h-[5px] w-[92%] rounded-full bg-secondary" />
            <div className="h-[5px] w-[97%] rounded-full bg-secondary" />
            <div className="h-[5px] w-[85%] rounded-full bg-secondary" />
          </div>

          <div className="mt-4 rounded-lg border border-border bg-paper/70 p-3">
            <p className="text-[7.5px] font-extrabold uppercase tracking-[0.13em] text-ink-muted">
              {t("fieldName")}
            </p>
            <p className="mt-0.5 font-document text-[12px] font-bold text-ink">Олена Коваленко</p>
            <div className="mt-2 flex items-end justify-between gap-2 border-t border-border/80 pt-2">
              <span className="font-document text-[14px] font-bold tabular-nums text-ink">25 000,00 грн</span>
              <span className="rounded-sm bg-finance-soft px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-wide text-finance">
                A4
              </span>
            </div>
            <p className="mt-1.5 min-h-[28px] font-document text-[9.5px] italic leading-[1.55] text-ink-soft">
              {typed}
              <span className="typing-cursor" />
            </p>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <p className="font-document text-[8.5px] text-ink-muted">{t("due")}</p>
              <div className="mt-1 h-px w-24 bg-input" />
            </div>
            <div className="text-right">
              <p className="font-document text-[8px] text-ink-muted">{t("signature")}</p>
              <div className="mt-1 h-px w-16 bg-input" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface/60 px-4 py-2.5 text-[8.5px] font-bold text-ink-muted">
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
