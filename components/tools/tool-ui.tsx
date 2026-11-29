"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, Copy, Minus, Plus } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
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

export function useCopyFeedback(duration = 2200) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  async function copy(text: string): Promise<boolean> {
    const ok = await writeClipboard(text);
    if (!ok) return false;
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), duration);
    return true;
  }
  return { copied, copy };
}

export function ToolCopyButton({
  value,
  label,
  className,
  variant = "outline",
}: {
  value: string;
  label: string;
  className?: string;
  variant?: ButtonProps["variant"];
}) {
  const { copied, copy } = useCopyFeedback();
  return (
    <Button type="button" variant={variant} size="sm" className={cn("h-9 gap-1.5", className)} onClick={() => void copy(value)}>
      {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      {label}
    </Button>
  );
}

export function ToolField({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={htmlFor} className="block text-caption font-bold leading-normal text-ink">{label}</label>
      {children}
      {hint ? <p className="text-caption leading-hint text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function ToolRange({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  disabled = false,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  display?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-caption font-bold text-ink">{label}</label>
        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-caption font-bold tabular-nums text-ink-soft">{display ?? value}</span>
      </div>
      <input
        id={id}
        type="range"
        className={cn("tool-range w-full", disabled && "cursor-not-allowed opacity-45")}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

export function ToolSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2.5 text-left text-caption font-bold text-ink transition-colors hover:border-[color:var(--tool-border)]"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-[color:var(--tool-accent)]" : "bg-[color:var(--input)]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-card shadow-sm transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}

export function ToolStepper({
  value,
  onChange,
  min = 1,
  max = 999,
  label,
  suffix,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  suffix?: string;
}) {
  const clamp = (next: number) => Math.max(min, Math.min(max, next));
  return (
    <div className="flex items-center gap-1.5">
      <Button type="button" variant="outline" size="icon" className="size-9 shrink-0" onClick={() => onChange(clamp(value - 1))} aria-label={`${label} —`}>
        <Minus className="size-3.5" aria-hidden="true" />
      </Button>
      <div className="relative min-w-0 flex-1">
        <input
          type="number"
          inputMode="numeric"
          aria-label={label}
          value={value}
          min={min}
          max={max}
          onChange={(event) => onChange(clamp(Number(event.target.value) || min))}
          className="h-9 w-full rounded-md border border-[color:var(--input)] bg-card px-2 text-center font-mono text-sm font-bold tabular-nums text-ink focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        />
        {suffix ? <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-micro text-ink-muted">{suffix}</span> : null}
      </div>
      <Button type="button" variant="outline" size="icon" className="size-9 shrink-0" onClick={() => onChange(clamp(value + 1))} aria-label={`${label} +`}>
        <Plus className="size-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}

export function ToolDateInput({
  id,
  value,
  onChange,
  label,
  min,
  max,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  label?: string;
  min?: string;
  max?: string;
}) {
  return (
    <input
      id={id}
      type="date"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-md border border-[color:var(--input)] bg-card px-3 text-caption font-bold text-ink focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    />
  );
}

export function ToolSelect({
  id,
  value,
  onChange,
  options,
  label,
  className,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        id={id}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full appearance-none rounded-md border border-[color:var(--input)] bg-card px-3 pr-9 text-caption font-bold text-ink focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
    </div>
  );
}

export function ToolColor({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-caption font-bold text-ink">{label}</label>
      <div className="flex items-center gap-2">
        <span className="font-mono text-micro uppercase text-ink-muted">{value}</span>
        <input
          id={id}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="size-8 cursor-pointer rounded border border-[color:var(--input)] bg-card p-0.5"
        />
      </div>
    </div>
  );
}

export function ResultHero({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-[color:var(--tool-border)] bg-[color:var(--tool-soft)] p-4 sm:p-5">
      <p className="text-micro font-extrabold uppercase tracking-[0.15em] text-[color:var(--tool-accent)]">{label}</p>
      <p className="mt-1 break-words font-mono text-xl font-extrabold leading-tight text-ink sm:text-2xl">{value}</p>
      {hint ? <p className="mt-1.5 text-caption leading-hint text-ink-soft">{hint}</p> : null}
    </div>
  );
}

export function StatCard({ label, value, tone }: { label: string; value: string; tone?: "accent" | "muted" }) {
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2.5">
      <p className="text-micro font-bold uppercase tracking-[0.08em] text-ink-muted">{label}</p>
      <p className={cn("mt-0.5 font-mono text-lg font-extrabold tabular-nums", tone === "accent" ? "text-[color:var(--tool-accent)]" : "text-ink")}>{value}</p>
    </div>
  );
}

export function ToolError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-caption font-bold leading-hint text-destructive">
      {children}
    </p>
  );
}
