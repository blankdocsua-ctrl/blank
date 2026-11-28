"use client";

import dynamic from "next/dynamic";
import type { DocumentDefinition } from "@/lib/documents";

// Форма й прев'ю потрібні лише після гідратації: статичний HTML документа
// містить текст, довідку та SEO-розмітку, але не дублює всі поля форми.
const Workspace = dynamic(
  () => import("@/components/document-workspace").then((module) => module.DocumentWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-8" aria-busy="true">
        <div className="h-[520px] animate-pulse rounded-lg border border-border bg-card/70" />
        <div className="h-[620px] animate-pulse rounded-lg border border-border bg-card/70" />
      </div>
    ),
  },
);

export function DocumentWorkspaceLoader({ doc, title }: { doc: DocumentDefinition; title: string }) {
  return <Workspace doc={doc} title={title} />;
}
