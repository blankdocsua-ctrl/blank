"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus, Sparkles } from "lucide-react";
import { formatNumber } from "@/lib/admin/format";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void): () => void {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function reducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_QUERY).matches;
}

function reducedMotionServerSnapshot(): boolean {
  return false;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, reducedMotionServerSnapshot);
}

export function AnimatedNumber({ value, className, digits = 0 }: { value: number; className?: string; digits?: number }) {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);

  useEffect(() => {
    const from = displayRef.current;
    if (from === value) return;
    let frame = 0;
    if (reduced) {
      frame = requestAnimationFrame(() => {
        displayRef.current = value;
        setDisplay(value);
      });
      return () => cancelAnimationFrame(frame);
    }
    const start = performance.now();
    const duration = 650;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      displayRef.current = next;
      setDisplay(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  if (digits > 0) {
    return (
      <span className={className}>
        {new Intl.NumberFormat("uk-UA", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(display)}
      </span>
    );
  }
  return <span className={className}>{formatNumber(display)}</span>;
}

export function Delta({ current, previous }: { current: number; previous: number }) {
  if (!previous) return <span className="admin-delta is-flat"><Minus aria-hidden="true" /> —</span>;
  const delta = ((current - previous) / previous) * 100;
  const up = delta >= 0;
  return (
    <span className={`admin-delta ${up ? "is-up" : "is-down"}`}>
      {up ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}
      {delta > 0 ? "+" : ""}{new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 1 }).format(delta)}%
    </span>
  );
}

export function Sparkline({ values, color = "var(--admin-blue)" }: { values: number[]; color?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const width = 132;
  const height = 38;
  const max = Math.max(1, ...values);
  const min = Math.min(...values, 0);
  const points = values.length
    ? values.map((value, index) => {
        const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width;
        const y = height - 4 - ((value - min) / (max - min || 1)) * (height - 8);
        return [x, y] as const;
      })
    : [[0, height] as const, [width, height] as const];
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg className="admin-sparkline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Panel({
  title,
  eyebrow,
  actions,
  children,
  className = "",
}: {
  title: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`admin-panel ${className}`}>
      <header className="admin-panel-head">
        <div>
          {eyebrow ? <p className="admin-eyebrow">{eyebrow}</p> : null}
          <h2>{title}</h2>
        </div>
        {actions ? <div className="admin-panel-actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-empty">
      <span className="admin-empty-icon" aria-hidden="true"><Sparkles /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
