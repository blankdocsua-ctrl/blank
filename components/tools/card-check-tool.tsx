"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolShell } from "@/components/tools/tool-shell";
import { StatCard, ToolError, ToolField, ToolSwitch } from "@/components/tools/tool-ui";
import { checkCard, formatCard } from "@/lib/finance-utils";
import { getTool } from "@/lib/tools";

const SYSTEM_LABEL = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  jcb: "JCB",
  unknown: "—",
} as const;

export function CardCheckTool() {
  const t = useTranslations("Tools");
  const tool = getTool("card-check")!;
  const [raw, setRaw] = useState("");
  const [masked, setMasked] = useState(true);
  const result = useMemo(() => checkCard(raw), [raw]);

  return (
    <ToolShell
      tool={tool}
      controls={
        <>
          <ToolField label={t("items.card-check.input")} htmlFor="card-input" hint={t("items.card-check.inputHint")}>
            <input
              id="card-input"
              type={masked ? "password" : "text"}
              value={formatCard(raw)}
              onChange={(event) => setRaw(formatCard(event.target.value))}
              placeholder="0000 0000 0000 0000"
              autoComplete="off"
              spellCheck={false}
              inputMode="numeric"
              maxLength={23}
              className="h-11 w-full rounded-md border border-[color:var(--input)] bg-card px-3 font-mono text-sm font-bold tracking-[0.08em] text-ink focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </ToolField>
          <ToolSwitch checked={masked} onChange={setMasked} label={t("items.card-check.mask")} />
          <p className="text-micro leading-hint text-ink-muted">{t("items.card-check.privacy")}</p>
        </>
      }
      result={
        <div className="paper-panel p-4 sm:p-5">
          <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("common.result")}</p>
          {!result.digits ? <div className="mt-4"><ToolError>{t("items.card-check.empty")}</ToolError></div> : null}
          {result.digits ? (
            <div className="mt-4 space-y-4">
              <div className={`rounded-lg border p-4 ${result.ok ? "border-[color:var(--success)]/30 bg-[color:var(--success-soft)]" : "border-destructive/30 bg-destructive/5"}`}>
                <div className="flex items-start gap-3">
                  {result.ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[color:var(--success)]" aria-hidden="true" /> : <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />}
                  <div>
                    <p className={`text-caption font-extrabold ${result.ok ? "text-[color:var(--success)]" : "text-destructive"}`}>{result.ok ? t("items.card-check.valid") : t("items.card-check.invalid")}</p>
                    <p className="mt-1 font-mono text-caption font-bold text-ink">{SYSTEM_LABEL[result.system]}</p>
                    <p className="mt-1 text-caption leading-hint text-ink-soft">{result.ok ? t("items.card-check.validHint") : t("items.card-check.invalidHint")}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <StatCard label={t("items.card-check.system")} value={SYSTEM_LABEL[result.system]} />
                <StatCard label={t("items.card-check.luhn")} value={result.luhn ? t("common.yes") : t("common.no")} />
                <StatCard label={t("items.card-check.length")} value={String(result.digits.length)} tone="accent" />
              </div>
              <p className="text-caption leading-hint text-ink-muted">{t("items.card-check.hint")}</p>
            </div>
          ) : null}
        </div>
      }
    />
  );
}
