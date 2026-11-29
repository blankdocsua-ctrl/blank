"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  applyTheme,
  hasManualTheme,
  readTheme,
  THEME_EVENT,
  type Theme,
} from "@/lib/theme";

type Props = {
  /** Підпис для читачів екрана, коли тему ще не визначено. */
  label: string;
  toDark: string;
  toLight: string;
  withText?: boolean;
  className?: string;
};

function subscribe(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    // Ручний вибір завжди сильніший за системний.
    if (hasManualTheme()) return;
    applyTheme(media.matches ? "dark" : "light", false);
    onChange();
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onChange);
  media.addEventListener("change", onSystem);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    media.removeEventListener("change", onSystem);
  };
}

/*
  Перемикач теми. Іконки показані обидві й керуються CSS (.dark),
  тому під час гідратації немає стрибка. Стан читаємо з DOM через
  useSyncExternalStore — це зовнішнє джерело істини, а не React-стан.
*/
export function ThemeToggle({ label, toDark, toLight, withText = false, className }: Props) {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "light");

  function toggle() {
    applyTheme(theme === "dark" ? "light" : "dark");
  }

  const nextLabel = theme === "dark" ? toLight : toDark;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${label}: ${nextLabel}`}
      title={nextLabel}
      aria-pressed={theme === "dark"}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-card/70 text-ink-muted transition-colors hover:border-[color:var(--input)] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        withText ? "px-3 text-caption font-bold" : "w-9",
        className,
      )}
    >
      <Sun className="size-4 dark:hidden" aria-hidden="true" />
      <Moon className="hidden size-4 dark:block" aria-hidden="true" />
      {withText && <span>{theme === "dark" ? toLight : toDark}</span>}
    </button>
  );
}
