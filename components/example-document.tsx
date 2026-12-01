import { getTranslations } from "next-intl/server";
import { ChevronDown, Copy, FilePenLine } from "lucide-react";
import { DocumentPaper } from "@/components/document-paper";
import { Button } from "@/components/ui/button";
import type { DocumentDefinition } from "@/lib/documents";
import { initialValues } from "@/lib/documents";
import { exampleFor } from "@/lib/document-examples";
import { buildDocumentModel, documentToText } from "@/lib/templates";

/**
 * Повний приклад заповнення просто в серверному HTML.
 * Блок закритий, доки його не відкриють, тому не заважає формі.
 *
 * Дії — звичайні кнопки й невеликий вбудований сценарій: він не додає
 * жодного клієнтського компонента до початкового JS сторінки.
 */
export async function ExampleDocument({ doc }: { doc: DocumentDefinition }) {
  const t = await getTranslations("DocumentPage");
  const values = { ...initialValues(doc), ...exampleFor(doc.slug) };
  const model = buildDocumentModel(doc, values);
  const text = documentToText(model);
  const rootId = `example-${doc.slug}`;

  const script = `(function(){
    var root = document.getElementById(${JSON.stringify(rootId)});
    if (!root) return;
    var text = root.querySelector("[data-example-text]");
    var toast = root.querySelector("[data-example-toast]");
    var timer = 0;
    function show(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.style.opacity = "1";
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(function(){ toast.style.opacity = "0"; }, 2600);
    }
    function copyExample() {
      var value = text ? text.textContent : "";
      function fallback() {
        try {
          var area = document.createElement("textarea");
          area.value = value;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          var ok = document.execCommand("copy");
          area.remove();
          show(ok ? root.dataset.copied : root.dataset.error);
        } catch (error) {
          show(root.dataset.error);
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function(){ show(root.dataset.copied); }, fallback);
      } else {
        fallback();
      }
    }
    function fillExample() {
      window.dispatchEvent(new CustomEvent("blank:fill-example", { detail: { slug: root.dataset.slug } }));
      var form = document.getElementById("document-form");
      if (form) {
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        form.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    }
    var copy = root.querySelector("[data-example-copy]");
    var fill = root.querySelector("[data-example-fill]");
    if (copy) copy.addEventListener("click", copyExample);
    if (fill) fill.addEventListener("click", fillExample);
  })();`;

  return (
    <section className="container-page pb-10 sm:pb-12" aria-labelledby="example-title">
      <details
        id={rootId}
        data-category={doc.category}
        data-slug={doc.slug}
        data-copied={t("exampleCopied")}
        data-error={t("exampleError")}
        className="group scroll-mt-24 overflow-hidden rounded-xl border border-border bg-card shadow-soft"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-surface/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:px-5 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0">
            <p id="example-title" className="eyebrow">{t("exampleTitle")}</p>
            <p className="mt-1 text-[13px] leading-5 text-ink-soft">
              {t("exampleNote")}
            </p>
          </div>
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-surface text-ink-soft transition-transform duration-200 group-open:rotate-180">
            <ChevronDown className="size-4" aria-hidden="true" />
          </span>
        </summary>

        <div className="border-t border-border/70 px-4 pb-5 pt-4 sm:px-5">
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 px-3 text-[12px]"
              data-example-copy
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {t("exampleCopy")}
            </Button>
            <Button
              type="button"
              variant="paper"
              size="sm"
              className="h-9 gap-1.5 border-[color:var(--cat-border)] px-3 text-[12px]"
              data-example-fill
            >
              <FilePenLine className="size-3.5" aria-hidden="true" />
              {t("exampleFill")}
            </Button>
          </div>
          <p
            data-example-toast
            role="status"
            aria-live="polite"
            className="mt-1 min-h-4 text-[12px] font-bold text-ink-soft opacity-0 transition-opacity"
          />
          <script
            type="text/plain"
            data-example-text
            dangerouslySetInnerHTML={{ __html: text }}
          />
          <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-[color:var(--background-deep)] p-3">
            <div className="mx-auto w-[794px]">
              <DocumentPaper
                model={model}
                label={t("exampleTitle")}
                className="shadow-paper"
              />
            </div>
          </div>
          <script dangerouslySetInnerHTML={{ __html: script }} />
        </div>
      </details>
    </section>
  );
}
