import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type BrandProps = {
  tagline: string;
  className?: string;
  compact?: boolean;
};

export function Brand({ tagline, className, compact = false }: BrandProps) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5 rounded-sm", className)}
      aria-label={`Бланк — ${tagline}`}
    >
      <span className="relative grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-card shadow-soft">
        <span className="font-document text-[20px] font-bold leading-none text-ink">Б</span>
        <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-[color:var(--housing)] ring-2 ring-card" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[18px] font-extrabold tracking-[-0.035em] text-ink">Бланк</span>
        {!compact && (
          <span className="mt-1 text-[8px] font-extrabold uppercase tracking-[0.1em] text-ink-muted">
            {tagline}
          </span>
        )}
      </span>
    </Link>
  );
}
