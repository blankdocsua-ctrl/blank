"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Link2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Toast = "copied" | "error" | null;

async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = url;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Системне «Поділитись», а без нього — копіювання посилання з тостом. */
export function ShareButton({ title }: { title: string }) {
  const t = useTranslations("Share");
  const [toast, setToast] = useState<Toast>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function showToast(value: Exclude<Toast, null>) {
    setToast(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2800);
  }

  async function share() {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    showToast((await copyLink(url)) ? "copied" : "error");
  }

  return (
    <>
      <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5 px-3" onClick={share}>
        <Share2 className="size-3.5" aria-hidden="true" />
        {t("button")}
      </Button>
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-4 bottom-5 z-[80] mx-auto flex max-w-sm items-center justify-center gap-2 rounded-lg border border-border bg-primary px-4 py-3 text-center text-caption font-bold text-primary-foreground shadow-lift transition-opacity duration-150 ease-out ${
          toast ? "opacity-100" : "opacity-0"
        }`}
      >
        {toast === "copied" && <Check className="size-4 shrink-0" aria-hidden="true" />}
        {toast === "error" && <Link2 className="size-4 shrink-0" aria-hidden="true" />}
        {toast === "copied" ? t("copied") : toast === "error" ? t("error") : ""}
      </div>
    </>
  );
}
