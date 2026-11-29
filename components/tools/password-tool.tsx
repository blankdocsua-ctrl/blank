"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Eraser, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/tools/tool-shell";
import { StatCard, ToolCopyButton, ToolError, ToolField, ToolRange, ToolStepper, ToolSwitch } from "@/components/tools/tool-ui";
import { generatePassword, passwordEntropy, passwordPool, strengthFor, type PasswordOptions } from "@/lib/password";
import { getTool } from "@/lib/tools";

const DEFAULTS: PasswordOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
};

export function PasswordTool() {
  const t = useTranslations("Tools");
  const tool = getTool("password")!;
  const [options, setOptions] = useState<PasswordOptions>(DEFAULTS);
  const [count, setCount] = useState(5);
  const [current, setCurrent] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const initialized = useRef(false);
  const pool = passwordPool(options);
  const entropy = useMemo(() => passwordEntropy(options.length, pool.length), [options.length, pool.length]);
  const strength = strengthFor(entropy);

  function generate(nextCount = count, nextOptions = options) {
    if (!passwordPool(nextOptions).length) {
      setError(true);
      setCurrent([]);
      return;
    }
    const next = Array.from({ length: nextCount }, () => generatePassword(nextOptions)).filter((value): value is string => Boolean(value));
    if (!next.length) {
      setError(true);
      return;
    }
    setError(false);
    setCurrent(next);
    setHistory((previous) => [...next, ...previous].slice(0, 40));
  }

  useEffect(() => {
    // Перший набір створюємо лише після монтування, коли доступний crypto.
    if (initialized.current) return;
    initialized.current = true;
    generate(5, DEFAULTS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update<K extends keyof PasswordOptions>(key: K, value: PasswordOptions[K]) {
    const next = { ...options, [key]: value };
    setOptions(next);
    generate(count, next);
  }

  function changeCount(value: number) {
    setCount(value);
    generate(value, options);
  }

  function clearAll() {
    setCurrent([]);
    setHistory([]);
    setError(false);
  }

  const strengthLabel = strength === "strong" ? t("items.password.strong") : strength === "medium" ? t("items.password.medium") : t("items.password.weak");
  const strengthColor = strength === "strong" ? "var(--success)" : strength === "medium" ? "var(--warning)" : "var(--destructive)";

  return (
    <ToolShell
      tool={tool}
      controls={
        <>
          <ToolRange id="password-length" label={t("items.password.length")} value={options.length} min={8} max={64} onChange={(value) => update("length", value)} />
          <div className="space-y-2">
            <ToolSwitch checked={options.uppercase} onChange={(value) => update("uppercase", value)} label={t("items.password.uppercase")} />
            <ToolSwitch checked={options.lowercase} onChange={(value) => update("lowercase", value)} label={t("items.password.lowercase")} />
            <ToolSwitch checked={options.digits} onChange={(value) => update("digits", value)} label={t("items.password.digits")} />
            <ToolSwitch checked={options.symbols} onChange={(value) => update("symbols", value)} label={t("items.password.symbols")} />
            <ToolSwitch checked={options.excludeAmbiguous} onChange={(value) => update("excludeAmbiguous", value)} label={t("items.password.excludeAmbiguous")} />
          </div>
          <ToolField label={t("items.password.count")}>
            <ToolStepper value={count} onChange={changeCount} min={1} max={20} label={t("items.password.count")} />
          </ToolField>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="sm" className="h-9 gap-1.5" onClick={() => generate()}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> {t("common.generate")}
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5" onClick={clearAll} disabled={!current.length && !history.length}>
              <Eraser className="size-3.5" aria-hidden="true" /> {t("common.clear")}
            </Button>
          </div>
          <p className="text-micro leading-hint text-ink-muted">{t("items.password.offline")}</p>
        </>
      }
      result={
        <div className="paper-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("common.result")}</p>
            {current.length ? <ToolCopyButton value={current.join("\n")} label={t("common.copyAll")} /> : null}
          </div>
          {error ? <div className="mt-4"><ToolError>{t("items.password.noClasses")}</ToolError></div> : null}
          <div className="mt-4 rounded-lg border border-border bg-secondary/30 p-3">
            <div className="flex items-center justify-between gap-3 text-micro font-extrabold uppercase tracking-[0.1em]">
              <span className="text-ink-muted">{t("items.password.strength")}</span>
              <span style={{ color: strengthColor }}>{strengthLabel} · {entropy} {t("items.password.bits")}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-card">
              <div className="h-full rounded-full transition-[width]" style={{ width: `${Math.min(100, Math.round(entropy / 1.28))}%`, backgroundColor: strengthColor }} />
            </div>
            <p className="mt-2 text-micro leading-hint text-ink-muted">{t("items.password.entropyHint")}</p>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <StatCard label={t("items.password.length")} value={String(options.length)} />
            <StatCard label={t("items.password.pool")} value={String(pool.length)} />
            <StatCard label={t("items.password.strength")} value={strengthLabel} tone="accent" />
          </div>
          <div className="mt-4 space-y-2">
            {current.map((password, index) => (
              <div key={`${password}-${index}`} className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
                <code className="min-w-0 flex-1 break-all font-mono text-caption font-bold text-ink">{password}</code>
                <ToolCopyButton value={password} label={t("common.copy")} variant="ghost" className="shrink-0 px-2" />
              </div>
            ))}
            {!current.length && !error ? <p className="text-caption text-ink-muted">{t("items.password.empty")}</p> : null}
          </div>
          <div className="mt-5 border-t border-border pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-micro font-extrabold uppercase tracking-[0.1em] text-ink-muted">{t("items.password.history")}</p>
              <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-micro" onClick={() => setHistory([])} disabled={!history.length}>
                <Eraser className="size-3" aria-hidden="true" /> {t("items.password.clearHistory")}
              </Button>
            </div>
            {history.length ? (
              <div className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
                {history.map((password, index) => (
                  <div key={`history-${password}-${index}`} className="flex items-center gap-2 rounded px-2 py-1 hover:bg-secondary/50">
                    <code className="min-w-0 flex-1 truncate font-mono text-caption text-ink-soft">{password}</code>
                    <ToolCopyButton value={password} label={t("common.copy")} variant="ghost" className="h-7 px-1.5 text-micro" />
                  </div>
                ))}
              </div>
            ) : <p className="mt-1 text-caption text-ink-muted">{t("items.password.historyEmpty")}</p>}
            <p className="mt-2 text-micro leading-hint text-ink-muted">{t("items.password.historyNote")}</p>
          </div>
        </div>
      }
    />
  );
}
