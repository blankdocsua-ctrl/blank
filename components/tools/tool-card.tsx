"use client";

import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { TOOL_ACCENTS, toolCardKey, type ToolDefinition } from "@/lib/tools";
import { ToolIcon } from "@/components/tools/tool-icon";

export function ToolCard({ tool }: { tool: ToolDefinition }) {
  const t = useTranslations("Tools");
  const cardKey = toolCardKey(tool.slug);
  const accent = TOOL_ACCENTS[tool.category];
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card p-5 shadow-soft outline-none transition-[border-color,box-shadow] duration-200 ease-out hover:border-[color:var(--tool-border)] hover:shadow-lift focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      style={{ "--tool-accent": accent.color, "--tool-soft": accent.soft, "--tool-border": accent.border } as CSSProperties}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="flex size-11 items-center justify-center rounded-lg"
          style={{ backgroundColor: accent.soft, color: accent.color }}
        >
          <ToolIcon name={tool.icon} className="size-5" />
        </span>
        <ArrowUpRight
          className="size-4 text-ink-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[color:var(--tool-accent)]"
          aria-hidden="true"
        />
      </div>
      <p className="mt-4 text-micro font-extrabold uppercase tracking-[0.14em]" style={{ color: accent.color }}>
        {t(`categories.${tool.category}`)}
      </p>
      <h3 className="mt-1 text-btn font-extrabold leading-normal tracking-[-0.015em] text-ink">
        {t(`items.${cardKey}.title`)}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-caption leading-normal text-ink-muted">{t(`items.${cardKey}.short`)}</p>
    </Link>
  );
}
