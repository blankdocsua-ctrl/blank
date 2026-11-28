"use client";

import { useEffect, useState } from "react";
import { LockKeyhole, PenLine } from "lucide-react";
import { useTranslations } from "next-intl";

const WORDS = "двадцять п'ять тисяч гривень 00 копійок";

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
          timer = setTimeout(typeNext, 42);
        } else {
          timer = setTimeout(run, 5200);
        }
      };
      timer = setTimeout(typeNext, 280);
    };

    run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[440px] lg:max-w-none" aria-hidden="true">
      <div className="absolute -inset-5 -z-10 rounded-2xl bg-[radial-gradient(circle_at_65%_25%,var(--card),transparent_60%)]" />
      <div className="absolute inset-x-5 -bottom-3 top-8 -z-10 rotate-[2.4deg] rounded-lg border border-border bg-secondary shadow-soft" />

      <div className="relative rotate-[-0.7deg] overflow-hidden rounded-lg border border-border bg-card shadow-paper">
        <div className="flex items-center justify-between border-b border-border bg-surface/55 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-border" />
            <span className="size-1.5 rounded-full bg-input" />
            <span className="size-1.5 rounded-full bg-secondary" />
          </div>
          <span className="inline-flex items-center gap-1 text-[8px] font-extrabold uppercase tracking-[0.15em] text-ink-muted">
            <LockKeyhole className="size-2.5" />
            {t("badge")}
          </span>
        </div>

        <div className="px-6 pb-6 pt-5 sm:px-8 sm:pb-7 sm:pt-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-full bg-finance-soft text-finance">
                <PenLine className="size-3.5" />
              </span>
              <div>
                <p className="text-[8px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">
                  Бланк · PDF
                </p>
                <p className="text-[9px] text-ink-muted">A4 · 20 mm</p>
              </div>
            </div>
            <span className="rounded-full border border-border bg-paper px-2 py-1 text-[7px] font-extrabold uppercase tracking-[0.12em] text-ink-muted">
              {t("formats")}
            </span>
          </div>

          <div className="mt-5 text-center">
            <p className="font-document text-[17px] font-bold tracking-[0.06em] text-ink">РОЗПИСКА</p>
            <p className="mt-1 font-document text-[9px] text-ink-muted">м. Київ, 26 листопада 2026 р.</p>
          </div>

          <div className="mt-4 space-y-[7px] font-document text-[9.5px] leading-[1.75] text-ink-soft">
            <div className="h-[5px] w-[92%] rounded-full bg-secondary" />
            <div className="h-[5px] w-[97%] rounded-full bg-secondary" />
            <div className="h-[5px] w-[85%] rounded-full bg-secondary" />
          </div>

          <div className="mt-4 rounded-md border border-border bg-surface/40 p-3">
            <p className="text-[7.5px] font-extrabold uppercase tracking-[0.14em] text-ink-muted">
              {t("fieldName")}
            </p>
            <p className="mt-0.5 font-document text-[11px] font-bold text-ink">Олена Коваленко</p>
            <div className="mt-2 flex items-end justify-between gap-2 border-t border-border pt-2">
              <span className="font-document text-[13px] font-bold text-ink">25 000,00 грн</span>
              <span className="rounded-sm bg-finance-soft px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-wide text-finance">
                A4
              </span>
            </div>
            <p className="mt-1.5 min-h-[28px] font-document text-[9px] italic leading-[1.5] text-ink-soft">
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

        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface/55 px-4 py-2.5 text-[8px] font-bold text-ink-muted">
          <span className="inline-flex items-center gap-1">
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