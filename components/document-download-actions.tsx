"use client";

import { ChevronDown, FileDown, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ExportFormat } from "@/lib/export-formats";

const OTHER_FORMATS: Exclude<ExportFormat, "pdf">[] = ["docx", "txt", "rtf", "html", "odt"];

type Props = {
  busy: ExportFormat | null;
  onDownload: (format: ExportFormat) => void;
  layout?: "stack" | "inline";
  compact?: boolean;
  disabled?: boolean;
  title?: string;
};

/*
  Одна помітна дія — PDF. Решта форматів — у компактному списку,
  щоб панель не перетворювалася на частокіл кнопок.
*/
export function DocumentDownloadActions({
  busy,
  onDownload,
  layout = "stack",
  compact = false,
  disabled = false,
  title,
}: Props) {
  const t = useTranslations("Workspace");
  const blocked = disabled || busy !== null;

  return (
    <div className={cn("flex gap-2", layout === "stack" ? "flex-col" : "flex-wrap items-center")}>
      <Button
        type="button"
        size={compact ? "sm" : "default"}
        className={cn("gap-1.5", compact ? "h-8 px-2 text-micro" : "h-11 px-3 text-caption", layout === "stack" && "w-full")}
        disabled={blocked}
        onClick={() => onDownload("pdf")}
        title={title}
      >
        {busy === "pdf" ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <FileDown className="size-4" aria-hidden="true" />
        )}
        {busy === "pdf" ? t("generatingPdf") : t("downloadPdf")}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size={compact ? "sm" : "default"}
            className={cn(
              "gap-1.5 border-[color:var(--input)]",
              compact ? "h-8 px-2 text-micro" : "h-10 px-3 text-caption",
              layout === "stack" && "w-full",
            )}
            disabled={blocked}
          >
            {busy && busy !== "pdf" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            )}
            {t("downloadOther")}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[15rem]">
          {OTHER_FORMATS.map((format) => (
            <DropdownMenuItem
              key={format}
              onSelect={() => onDownload(format)}
              className="items-start gap-2.5"
            >
              <span className="mt-0.5 grid min-w-9 place-items-center rounded border border-border bg-surface px-1 py-0.5 font-mono text-micro font-bold uppercase text-ink-muted">
                {format}
              </span>
              <span className="min-w-0">
                <span className="block text-caption font-extrabold text-ink">{t(`formats.${format}.title`)}</span>
                <span className="mt-0.5 block text-micro leading-hint text-ink-muted">{t(`formats.${format}.hint`)}</span>
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
