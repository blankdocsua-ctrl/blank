import type { DocumentBlock, DocumentModel } from "@/lib/templates";
import { cn } from "@/lib/utils";

function Block({ block, field }: { block: DocumentBlock; field?: string }) {
  const attrs = field ? { "data-doc-field": field } : {};
  switch (block.kind) {
    case "title":
      return <p {...attrs} className="doc-title mt-1 text-center">{block.text}</p>;
    case "meta":
      return <p {...attrs} className="mt-1 text-right text-[9.5pt] leading-[1.3] text-[color:var(--doc-muted)]">{block.text}</p>;
    case "header":
      return (
        <div {...attrs} className="ml-auto max-w-[78%] text-right text-[9.5pt] leading-[1.3] text-[color:var(--doc-soft)]">
          {block.lines.map((line, index) => (
            <p key={index} className="break-words">
              {line}
            </p>
          ))}
        </div>
      );
    case "paragraph":
      return (
        <p {...attrs} className="doc-paragraph mt-[7pt] indent-[1.25em] text-[color:var(--doc-ink)] first:mt-[10pt]">
          {block.text}
        </p>
      );
    case "signatures":
      return (
        <div {...attrs} className="doc-signatures pt-[18pt]">
          {block.lead && <p className="mb-[6pt] text-[10pt] font-bold">{block.lead}</p>}
          <div className="space-y-[8pt]">
            {block.items.map((item, index) => (
              <p key={index} className="break-words text-[10pt] leading-[1.35] text-[color:var(--doc-soft)]">
                {item.text}
                {item.hint && (
                  <span className="ml-1 align-baseline text-[9pt] italic text-[color:var(--doc-hint)]">{item.hint}</span>
                )}
              </p>
            ))}
          </div>
        </div>
      );
    default:
      return null;
  }
}

export function DocumentPaper({
  model,
  blocks,
  fields,
  label,
  className,
  pristine = false,
}: {
  model?: DocumentModel;
  blocks?: DocumentBlock[];
  fields?: string[][];
  label: string;
  className?: string;
  pristine?: boolean;
}) {
  const content = blocks ?? model?.blocks ?? [];
  return (
    <div
      className={cn("a4-paper", pristine && "is-pristine", className)}
      role="region"
      aria-label={label}
      lang="uk"
      dir="ltr"
    >
      <div className="doc-body flex h-full min-h-full flex-col">
        {content.map((block, index) => (
          <Block key={`${block.kind}-${index}`} block={block} field={fields?.[index]?.join(" ")} />
        ))}
      </div>
    </div>
  );
}
