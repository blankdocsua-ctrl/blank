"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";

const KEY = "blank:locale-scroll";

/** Повертає вертикальну позицію після зміни мови, не смикаючи сторінку. */
export function ScrollRestore() {
  const pathname = usePathname();
  const locale = useLocale();

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(KEY);
    } catch {
      return;
    }
    if (raw === null) return;
    const target = Number(raw);
    if (!Number.isFinite(target)) {
      window.sessionStorage.removeItem(KEY);
      return;
    }

    const html = document.documentElement;
    const previous = html.style.scrollBehavior;
    const restore = () => {
      html.style.scrollBehavior = "auto";
      window.scrollTo(0, Math.max(0, target));
    };

    restore();
    const frame = window.requestAnimationFrame(restore);
    const timer = window.setTimeout(() => {
      restore();
      html.style.scrollBehavior = previous;
      try {
        window.sessionStorage.removeItem(KEY);
      } catch {
        // Нічого не робимо.
      }
    }, 120);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      html.style.scrollBehavior = previous;
    };
  }, [locale, pathname]);

  return null;
}
