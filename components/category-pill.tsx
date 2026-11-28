import type { Category } from "@/lib/documents";
import { cn } from "@/lib/utils";

export function CategoryPill({
  category,
  label,
  className,
}: {
  category: Category;
  label: string;
  className?: string;
}) {
  return (
    <span
      data-category={category}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] cat-bg cat-text cat-border",
        className,
      )}
    >
      <span className="size-1.5 rounded-full cat-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
