import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type BrandProps = {
  tagline: string;
  className?: string;
  compact?: boolean;
};

/*
  Знак «Бланка»: аркуш із загнутим кутом і синьою печаткою.
  Намальовано CSS-ом, без картинок — важить нуль і завжди чіткий.
*/
export function Brand({ tagline, className, compact = false }: BrandProps) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5 rounded-sm", className)}
      aria-label={`Бланк — ${tagline}`}
    >
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] border border-border bg-card shadow-soft transition-[border-color,box-shadow] duration-200 group-hover:border-[color:var(--input)] group-hover:shadow-lift">
        <span className="font-document text-[20px] font-bold leading-none text-ink">Б</span>
        <span
          aria-hidden="true"
          className="absolute -right-px -top-px size-2.5 bg-[color:var(--secondary)] shadow-[-1px_1px_0_rgba(10,26,48,0.14)]"
          style={{ clipPath: "polygon(100% 0, 100% 100%, 0 0)" }}
        />
        <span aria-hidden="true" className="absolute bottom-1 right-1 size-1.5 rounded-full bg-accent" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[18px] font-extrabold tracking-[-0.035em] text-ink">Бланк</span>
        {!compact && (
          <span className="mt-1 hidden whitespace-nowrap text-[8.5px] font-extrabold uppercase tracking-[0.11em] text-ink-muted lg:block">
            {tagline}
          </span>
        )}
      </span>
    </Link>
  );
}
