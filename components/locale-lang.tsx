"use client";

import { useEffect } from "react";

/** Синхронізує атрибут lang для клієнтської навігації; у статичному HTML мову виставляє postbuild. */
export function LocaleLang({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = "ltr";
  }, [locale]);
  return null;
}
