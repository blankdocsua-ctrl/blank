"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { UniversalSearch } from "@/components/search/universal-search";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const NAV = [
  { key: "documents", href: "/#documents" },
  { key: "tools", href: "/tools" },
  { key: "drafts", href: "/drafts" },
] as const;

export function SiteHeader() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Головна — це хаб, тому на ній не підсвічуємо жоден розділ.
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
        "header-blur fixed inset-x-0 top-0 z-50 border-b transition-[border-color,box-shadow,background-color] duration-300",
        scrolled || open
          ? "border-border/90 shadow-soft"
          : "border-transparent",
      )}
    >
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Brand tagline={t("brand")} />

        <nav className="hidden items-center gap-1 md:flex" aria-label={t("menu")}>
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active === item.key ? "page" : undefined}
              className={cn(
                "relative rounded-md px-3 py-2 text-[13px] font-bold text-ink-soft transition-colors hover:bg-secondary/70 hover:text-ink",
                active === item.key && "bg-secondary/65 text-primary after:absolute after:inset-x-3 after:bottom-1 after:h-[2px] after:rounded-full after:bg-[color:var(--accent)]",
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <UniversalSearch />
          <LanguageSwitcher />
          <Button asChild size="sm" className="hidden h-9 gap-1.5 rounded-md px-3.5 lg:inline-flex">
            <Link href="/#documents">
              {t("cta")}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? t("close") : t("menu")}
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      <div
        id="mobile-navigation"
        className={cn(
          "border-t border-border bg-[color:var(--card)] px-5 pb-5 pt-3 md:hidden",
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
                "border-b border-border/70 py-3.5 text-[15px] font-bold text-ink-soft transition-colors hover:text-primary",
                active === item.key && "text-primary",
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>
        <Button asChild size="lg" className="mt-4 w-full">
          <Link href="/#documents" onClick={() => setOpen(false)}>
            {t("cta")}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
