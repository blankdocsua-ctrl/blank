"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

function ToolLoading() {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]" aria-busy="true">
      <div className="h-72 animate-pulse rounded-lg border border-border bg-card/70" />
      <div className="h-96 animate-pulse rounded-lg border border-border bg-card/70" />
    </div>
  );
}

// Кожен інструмент — окремий чанк: на сторінці вантажиться лише потрібний.
const TOOL_COMPONENTS: Record<string, ComponentType> = {
  "days-between": dynamic(() => import("@/components/tools/date-calculator-tool").then((m) => m.DaysBetweenTool), { loading: ToolLoading }),
  "date-plus": dynamic(() => import("@/components/tools/date-calculator-tool").then((m) => m.DatePlusTool), { loading: ToolLoading }),
  age: dynamic(() => import("@/components/tools/date-calculator-tool").then((m) => m.AgeTool), { loading: ToolLoading }),
  "vacation-calc": dynamic(() => import("@/components/tools/date-calculator-tool").then((m) => m.VacationCalcTool), { loading: ToolLoading }),
  "qr-code": dynamic(() => import("@/components/tools/qr-code-tool").then((m) => m.QrCodeTool), { loading: ToolLoading }),
  password: dynamic(() => import("@/components/tools/password-tool").then((m) => m.PasswordTool), { loading: ToolLoading }),
  "iban-check": dynamic(() => import("@/components/tools/iban-check-tool").then((m) => m.IbanCheckTool), { loading: ToolLoading }),
  "card-check": dynamic(() => import("@/components/tools/card-check-tool").then((m) => m.CardCheckTool), { loading: ToolLoading }),
  "ua-calendar": dynamic(() => import("@/components/tools/ua-calendar-tool").then((m) => m.UaCalendarTool), { loading: ToolLoading }),
  resume: dynamic(() => import("@/components/tools/resume-tool").then((m) => m.ResumeTool), { loading: ToolLoading }),
  invoice: dynamic(() => import("@/components/tools/invoice-tool").then((m) => m.InvoiceTool), { loading: ToolLoading }),
};

export function ToolPageContent({ slug }: { slug: string }) {
  const Selected = TOOL_COMPONENTS[slug];
  return Selected ? <Selected /> : null;
}
