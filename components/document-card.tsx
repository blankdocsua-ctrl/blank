import { ArrowUpRight, FileText } from "lucide-react";
import type { DocumentDefinition } from "@/lib/documents";
import { CategoryPill } from "@/components/category-pill";
import { DocumentIcon } from "@/components/document-icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type DocumentCardData = {
  doc: DocumentDefinition;
  title: string;
  short: string;
  categoryLabel: string;
};

export function DocumentCard({
  data,
  createLabel,
  className,
}: {
  data: DocumentCardData;
  createLabel: string;
  className?: string;
}) {
  const { doc, title, short, categoryLabel } = data;
  return (
    <Link
      href={`/documents/${doc.slug}`}
      aria-label={`${title} — ${createLabel}`}
      data-category={doc.category}
      className={cn(
        "group relative block h-full rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <article className="relative flex h-full flex-col rounded-lg border border-border bg-card p-5 shadow-soft transition-[box-shadow,border-color] duration-200 ease-out group-hover:border-[color:var(--cat-border)] group-hover:shadow-lift group-focus-visible:border-[color:var(--cat-border)] sm:p-6">
        <span className="absolute inset-x-5 top-0 h-[2px] rounded-b-full cat-dot opacity-70 transition-opacity group-hover:opacity-100" />
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-10 place-items-center rounded-md border cat-border cat-bg cat-text">
            <DocumentIcon icon={doc.icon} />
          </span>
          <CategoryPill category={doc.category} label={categoryLabel} />
        </div>
        <h3 className="mt-5 text-[17px] font-extrabold leading-[1.3] tracking-[-0.02em] text-ink transition-colors group-hover:text-[color:var(--cat)]">
          {title}
        </h3>
        <p className="mt-2 line-clamp-3 text-[12.5px] leading-6 text-ink-soft">{short}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-muted">
            <FileText className="size-3" aria-hidden="true" />
            PDF · DOCX
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-extrabold text-[color:var(--cat)]">
            {createLabel}
            <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </article>
    </Link>
  );
}
