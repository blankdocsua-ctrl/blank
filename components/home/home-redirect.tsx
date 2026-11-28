"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { rememberedLocale } from "@/lib/locale-cookie";

/** Статичний корінь: веде на збережену мову або на українську версію. */
export function HomeRedirect() {
  useEffect(() => {
    const saved = rememberedLocale();
    window.location.replace(saved ? `/${saved}/` : "/uk/");
  }, []);

  return (
    <main className="grid min-h-svh place-items-center px-6">
      <div className="w-full max-w-sm text-center">
        <p className="font-document text-5xl font-bold tracking-[-0.06em] text-primary">Бланк</p>
        <p className="mt-4 text-sm text-ink-soft">Перенаправляємо на потрібну мовну версію…</p>
        <Link
          href="/uk/"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
        >
          Перейти на сайт
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
