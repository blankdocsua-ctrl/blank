"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Languages } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { rememberLocale } from "@/lib/locale-cookie";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const LABEL: Record<Locale, string> = {
  uk: "Українська",
  en: "English",
  pl: "Polski",
};

const SCROLL_KEY = "blank:locale-scroll";

export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("Language");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    rememberLocale(next);
    // Запам'ятовуємо позицію до зміни мови, щоб не повертатися на початок сторінки.
    try {
      window.sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    } catch {
      // Без sessionStorage перехід усе одно працює.
    }
    const suffix = `${window.location.search}${window.location.hash}`;
    startTransition(() => {
      router.replace(`${pathname}${suffix}`, { locale: next, scroll: false });
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("h-9 gap-1.5 rounded-md px-2.5 text-[12px] font-extrabold", className)}
          aria-label={t("switch")}
          disabled={pending}
        >
          <Languages className="size-4" aria-hidden="true" />
          <span className="uppercase">{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">
          {t("label")}
        </p>
        {routing.locales.map((item) => (
          <DropdownMenuItem key={item} onSelect={() => choose(item)} className="justify-between">
            <span className={cn(item === locale && "font-bold")}>{LABEL[item]}</span>
            {item === locale && <Check className="size-4 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
