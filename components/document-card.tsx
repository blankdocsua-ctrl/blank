import { ArrowUpRight, FileText } from "lucide-react";
import type { DocumentDefinition } from "@/lib/documents";
import { CategoryPill } from "@/components/category-pill";
import { DocumentIcon } from "@/components/document-icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type DocumentCardData = {
  /** Картці потрібні лише ці три поля, а не вся схема документа. */
  doc: Pick<DocumentDefinition, "slug" | "category" | "icon">;
  title: string;
  short: string;
  scenario?: string;
  categoryLabel: string;
};

/*
  Картка документа.
  Наведення: піднімається лише тінь, колір заголовка стає кольором категорії,
  знизу виїжджає тонка кольорова лінія. Текст не рухається й не розмивається.
*/
export function DocumentCard({
  data,
  createLabel,
  className,
}: {
  data: DocumentCardData;
  createLabel: string;
  className?: string;
}) {
  const { doc, title, short, scenario, categoryLabel } = data;
  return (
    <Link
      href={`/documents/${doc.slug}`}
      aria-label={`${title} — ${createLabel}`}
      data-category={doc.category}
      className={cn(
        "group relative block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      <article className="relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card p-5 shadow-soft transition-[box-shadow,border-color] duration-200 ease-out group-hover:border-[color:var(--cat-border)] group-hover:shadow-lift group-focus-visible:border-[color:var(--cat-border)] sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="grid size-10 place-items-center rounded-lg border cat-border cat-bg cat-text">
            <DocumentIcon icon={doc.icon} />
          </span>
          <CategoryPill category={doc.category} label={categoryLabel} />
        </div>

        <h3 className="mt-4 text-[16.5px] font-extrabold leading-[1.3] tracking-[-0.02em] text-ink transition-colors duration-150 group-hover:text-[color:var(--cat)]">
          {title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-[1.55] text-ink-soft">{short}</p>
        {scenario && (
          <p className="mt-1.5 line-clamp-1 text-[12px] leading-4 text-ink-muted">{scenario}</p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.08em] text-ink-muted">
            <FileText className="size-3" aria-hidden="true" />
            PDF · DOCX · TXT · RTF
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-extrabold text-[color:var(--cat)]">
            {createLabel}
            <ArrowUpRight
              className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 bg-[color:var(--cat)] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
      </article>
    </Link>
  );
}
