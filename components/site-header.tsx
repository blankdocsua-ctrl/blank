"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, FileText, Menu, Moon, Sun, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { applyTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV = [
  { key: "documents", href: "/#documents" },
  { key: "tools", href: "/tools" },
  { key: "drafts", href: "/drafts" },
] as const;

export function SiteHeader() {
  const t = useTranslations("Nav");
  const tTheme = useTranslations("Theme");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 8);
        frame = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Головна — хаб, тому жоден пункт там не «активний».
  const active: "documents" | "tools" | "drafts" | null =
    pathname === "/"
      ? null
      : pathname.startsWith("/tools")
        ? "tools"
        : pathname.startsWith("/drafts")
          ? "drafts"
          : "documents";

  return (
    <header
      className={cn(
        "header-blur fixed inset-x-0 top-0 z-50 border-b transition-[border-color,box-shadow] duration-300",
        scrolled || open ? "border-border shadow-[0_1px_0_rgba(216,209,193,0.9),0_10px_28px_-24px_rgba(10,26,48,0.5)]" : "border-transparent",
      )}
    >
      <div className="container-page flex h-[68px] items-center justify-between gap-3">
        <Brand tagline={t("brand")} />

        <nav className="hidden items-center gap-0.5 md:flex" aria-label={t("menu")}>
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active === item.key ? "page" : undefined}
              className={cn(
                "relative rounded-md px-3 py-2 text-[13.5px] font-bold text-ink-soft transition-colors hover:bg-secondary/60 hover:text-ink",
                active === item.key && "text-primary",
              )}
            >
              {t(item.key)}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-x-3 -bottom-0.5 h-[2px] origin-left rounded-full bg-accent transition-transform duration-200",
                  active === item.key ? "scale-x-100" : "scale-x-0",
                )}
              />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle label={tTheme("label")} toDark={tTheme("toDark")} toLight={tTheme("toLight")} />
          <LanguageSwitcher />
          <Button asChild size="sm" className="hidden h-9 gap-1.5 rounded-md px-3.5 sm:inline-flex">
            <Link href="/#documents">
              {t("cta")}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-md text-ink-soft transition-colors hover:bg-secondary/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? t("close") : t("menu")}
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div
        id="mobile-navigation"
        className={cn(
          "border-t border-border bg-card px-4 pb-5 pt-2 md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <nav className="flex flex-col" aria-label={t("menu")}>
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active === item.key ? "page" : undefined}
              className={cn(
                "flex items-center justify-between border-b border-border/70 py-3.5 text-[16px] font-bold text-ink-soft transition-colors hover:text-primary",
                active === item.key && "text-primary",
              )}
            >
              {t(item.key)}
              <ArrowUpRight className="size-4 text-ink-muted" aria-hidden="true" />
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => {
            const dark = document.documentElement.classList.contains("dark");
            applyTheme(dark ? "light" : "dark");
          }}
          className="mt-1 flex w-full items-center justify-between border-b border-border/70 py-3.5 text-[16px] font-bold text-ink-soft transition-colors hover:text-primary"
        >
          <span className="inline-flex items-center gap-2">
            <Sun className="size-4 dark:hidden" aria-hidden="true" />
            <Moon className="hidden size-4 dark:block" aria-hidden="true" />
            {tTheme("menu")}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-muted">
            <span className="dark:hidden">{tTheme("light")}</span>
            <span className="hidden dark:inline">{tTheme("dark")}</span>
          </span>
        </button>
        <Button asChild size="lg" className="mt-4 w-full">
          <Link href="/#documents" onClick={() => setOpen(false)}>
            <FileText className="size-4" aria-hidden="true" />
            {t("cta")}
          </Link>
        </Button>
      </div>
    </header>
  );
}
