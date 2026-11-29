"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { ToolShell } from "@/components/tools/tool-shell";
import { StatCard, ToolCopyButton, ToolError, ToolField, ToolSwitch } from "@/components/tools/tool-ui";
import { checkIban, formatIban, maskIban } from "@/lib/finance-utils";
import { getTool } from "@/lib/tools";

export function IbanCheckTool() {
  const t = useTranslations("Tools");
  const tool = getTool("iban-check")!;
  const [raw, setRaw] = useState("");
  const [masked, setMasked] = useState(false);
  const result = useMemo(() => checkIban(raw), [raw]);
  const issueText = result.issue === "empty"
    ? t("items.iban-check.issueEmpty")
    : result.issue === "chars"
      ? t("items.iban-check.issueChars")
      : result.issue === "country"
        ? t("items.iban-check.issueCountry")
        : result.issue === "length"
          ? t("items.iban-check.issueLength", { expected: result.expectedLength ?? 29 })
          : result.issue === "checksum"
            ? t("items.iban-check.issueChecksum")
            : "";

  return (
    <ToolShell
      tool={tool}
      controls={
        <>
          <ToolField label={t("items.iban-check.input")} htmlFor="iban-input" hint={t("items.iban-check.inputHint")}>
            <input
              id="iban-input"
              type={masked ? "password" : "text"}
              value={raw}
              onChange={(event) => setRaw(formatIban(event.target.value))}
              placeholder="UA00 0000 0000 0000 0000 0000 0000"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              maxLength={42}
              className="h-11 w-full rounded-md border border-[color:var(--input)] bg-card px-3 font-mono text-caption font-bold uppercase tracking-[0.02em] text-ink focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </ToolField>
          <ToolSwitch checked={masked} onChange={setMasked} label={t("items.iban-check.mask")} />
          <p className="text-micro leading-hint text-ink-muted">{t("items.iban-check.privacy")}</p>
        </>
      }
      result={
        <div className="paper-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("common.result")}</p>
            {result.normalized ? <ToolCopyButton value={result.normalized} label={t("common.copy")} /> : null}
          </div>
          {!result.normalized ? <div className="mt-4"><ToolError>{issueText}</ToolError></div> : null}
          {result.normalized ? (
            <div className="mt-4 space-y-4">
              <div className={`rounded-lg border p-4 ${result.ok ? "border-[color:var(--success)]/30 bg-[color:var(--success-soft)]" : "border-destructive/30 bg-destructive/5"}`}>
                <div className="flex items-start gap-3">
                  {result.ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[color:var(--success)]" aria-hidden="true" /> : <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />}
                  <div className="min-w-0">
                    <p className={`text-caption font-extrabold ${result.ok ? "text-[color:var(--success)]" : "text-destructive"}`}>{result.ok ? t("items.iban-check.valid") : t("items.iban-check.invalid")}</p>
                    <p className="mt-1 break-all font-mono text-caption font-bold leading-normal text-ink">{masked ? maskIban(result.normalized) : result.formatted}</p>
                    {!result.ok ? <p className="mt-1.5 text-caption leading-hint text-ink-soft">{issueText}</p> : null}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <StatCard label={t("items.iban-check.country")} value={result.country || "—"} />
                <StatCard label={t("items.iban-check.length")} value={`${result.normalized.length}${result.expectedLength ? ` / ${result.expectedLength}` : ""}`} />
                <StatCard label={t("items.iban-check.checksum")} value={result.issue === "checksum" || !result.ok ? "—" : "OK"} tone="accent" />
              </div>
              {result.ok ? <p className="text-caption leading-hint text-ink-muted">{t("items.iban-check.validHint")}</p> : null}
            </div>
          ) : null}
        </div>
      }
    />
  );
}
