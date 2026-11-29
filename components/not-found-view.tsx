"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, FileQuestion } from "lucide-react";

const COPY = {
  uk: {
    code: "404",
    title: "Сторінку не знайдено",
    text: "Можливо, посилання застаріле або в адресі є помилка.",
    home: "На головну",
    documents: "До документів",
  },
  en: {
    code: "404",
    title: "Page not found",
    text: "The link may be outdated or the address may contain a mistake.",
    home: "Home",
    documents: "Documents",
  },
  pl: {
    code: "404",
    title: "Nie znaleziono strony",
    text: "Link może być nieaktualny lub adres zawiera błąd.",
    home: "Strona główna",
    documents: "Dokumenty",
  },
} as const;

export function NotFoundView() {
  const pathname = usePathname() ?? "/";
  const segment = pathname.split("/")[1];
  const locale = segment === "en" || segment === "pl" ? segment : "uk";
  const copy = COPY[locale];

  return (
    <main className="grid min-h-svh place-items-center px-6 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-soft sm:p-10">
        <p className="font-document text-7xl font-bold leading-none tracking-[-0.04em] text-ink-muted">
          {copy.code}
        </p>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          {copy.title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink-soft">{copy.text}</p>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={`/${locale}/`}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
          >
            {copy.home}
          </Link>
          <Link
            href={`/${locale}/#documents`}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-bold text-ink"
          >
            <FileQuestion className="size-4" aria-hidden="true" />
            {copy.documents}
          </Link>
        </div>
        <p className="mt-6 flex items-center gap-2 text-caption text-ink-muted">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <Link href={`/${locale}/`} className="underline underline-offset-2">
            {copy.home}
          </Link>
        </p>
      </div>
    </main>
  );
}
