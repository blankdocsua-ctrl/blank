import { getTranslations } from "next-intl/server";
import { LockKeyhole } from "lucide-react";
import { Brand } from "@/components/brand";
import { Link } from "@/i18n/navigation";
import { DOCUMENTS } from "@/lib/documents";
import { CATEGORY_META, categoryPath } from "@/lib/categories";

export async function SiteFooter() {
  const t = await getTranslations("Footer");
  const tn = await getTranslations("Nav");
  const td = await getTranslations("Docs");
  const tc = await getTranslations("Categories");

  return (
    <footer className="mt-auto border-t border-border bg-surface/50">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_0.7fr] lg:gap-10 lg:py-14">
        <div>
          <Brand tagline={tn("brand")} />
          <p className="mt-4 max-w-[34ch] text-[13px] leading-6 text-ink-soft">{t("tagline")}</p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[color:var(--finance-border)] bg-[color:var(--finance-soft)] px-2.5 py-1 text-[12px] font-extrabold text-[color:var(--finance)]">
            <LockKeyhole className="size-3" aria-hidden="true" />
            {t("local")}
          </p>
          <p className="mt-3 max-w-[36ch] text-[12px] leading-5 text-ink-muted">{t("analytics")}</p>
        </div>

        <div>
          <h2 className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">
            {t("documents")}
          </h2>
          <ul className="mt-3.5 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-1">
            {DOCUMENTS.slice(0, 6).map((doc) => (
              <li key={doc.slug}>
                <Link
                  href={`/documents/${doc.slug}`}
                  className="text-[12.5px] leading-6 text-ink-soft transition-colors hover:text-primary"
                >
                  {td(`${doc.slug}.title`)}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/#documents"
                className="text-[12.5px] font-bold leading-6 text-primary transition-colors hover:text-accent"
              >
                {t("allDocuments")} →
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">
            {t("categories")}
          </h2>
          <ul className="mt-3.5 flex flex-col gap-2">
            {CATEGORY_META.map((category) => (
              <li key={category.id} data-category={category.id}>
                <Link
                  href={categoryPath(category.id)}
                  className="text-[12.5px] leading-6 text-ink-soft transition-colors hover:text-[color:var(--cat)]"
                >
                  {tc(category.id)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-ink-muted">
            {t("info")}
          </h2>
          <ul className="mt-3.5 flex flex-col gap-2">
            <li>
              <Link href="/" className="text-[12.5px] leading-6 text-ink-soft transition-colors hover:text-primary">
                {t("home")}
              </Link>
            </li>
            <li>
              <Link href="/#documents" className="text-[12.5px] leading-6 text-ink-soft transition-colors hover:text-primary">
                {t("allDocuments")}
              </Link>
            </li>
            <li>
              <Link href="/tools" className="text-[12.5px] leading-6 text-ink-soft transition-colors hover:text-primary">
                {tn("tools")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/80">
        <div className="container-page flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-[12px] leading-5 text-ink-muted">{t("disclaimer")}</p>
          <p className="shrink-0 text-[12px] font-bold tracking-wide text-ink-soft">{t("copyright")}</p>
        </div>
      </div>
    </footer>
  );
}
