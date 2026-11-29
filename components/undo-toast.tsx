"use client";

import { useEffect } from "react";
import { Undo2, X } from "lucide-react";

export function UndoToast({
  message,
  actionLabel,
  onAction,
  onClose,
  duration = 5000,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
  onClose: () => void;
  duration?: number;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, duration);
    return () => window.clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-lg border border-[color:var(--input)] bg-ink px-3.5 py-3 text-card shadow-lift sm:bottom-6"
    >
      <p className="min-w-0 flex-1 text-caption font-bold leading-hint">{message}</p>
      <button
        type="button"
        onClick={onAction}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-card/15 px-2.5 text-caption font-extrabold text-card transition-colors hover:bg-card/25"
      >
        <Undo2 className="size-3.5" aria-hidden="true" />
        {actionLabel}
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label={actionLabel}
        className="grid size-7 shrink-0 place-items-center rounded-md text-card/70 transition-colors hover:bg-card/15 hover:text-card"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
