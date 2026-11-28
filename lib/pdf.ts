"use client";

import type { DocumentBlock, DocumentModel } from "@/lib/templates";
import { ensurePdfFont, getPdfMake } from "@/lib/pdf-fonts";

type PdfNode = Record<string, unknown>;

function blockToContent(block: DocumentBlock, fontSize = 11.5): PdfNode {
  switch (block.kind) {
    case "title":
      return {
        text: block.text,
        fontSize: 13.5,
        bold: true,
        alignment: "center",
        characterSpacing: 0.4,
        lineHeight: 1.16,
        margin: [0, 0, 0, 6],
      };
    case "meta":
      return {
        text: block.text,
        fontSize,
        alignment: "right",
        lineHeight: 1.2,
        margin: [0, 0, 0, 10],
      };
    case "header":
      return {
        text: block.lines.join("\n"),
        fontSize,
        alignment: "right",
        lineHeight: 1.15,
        margin: [0, 0, 0, 12],
      };
    case "paragraph":
      return {
        text: block.text,
        fontSize,
        alignment: "justify",
        lineHeight: 1.2,
        margin: [0, 0, 0, 7],
      };
    case "signatures":
      return {
        unbreakable: true,
        margin: [0, 18, 0, 0],
        stack: [
          ...(block.lead
            ? [{ text: block.lead, fontSize, bold: true, margin: [0, 0, 0, 6] } as PdfNode]
            : []),
          ...block.items.map(
            (item): PdfNode => ({
              text: [
                { text: item.text, fontSize },
                ...(item.hint
                  ? [{ text: ` ${item.hint}`, fontSize: 9.5, italics: true, color: "#59625b" }]
                  : []),
              ],
              margin: [0, 0, 0, 12],
              lineHeight: 1.15,
            }),
          ),
        ],
      };
    default:
      return { text: "" };
  }
}

export async function generatePdfBlob(model: DocumentModel): Promise<Blob> {
  const font = await ensurePdfFont("serif");
  const pdfMake = await getPdfMake();

  // Підписи не відриваємо від останнього абзацу: тримаємо їх одним блоком.
  const content = model.blocks.map((block) => blockToContent(block));
  for (let index = 0; index < model.blocks.length; index += 1) {
    if (model.blocks[index].kind !== "signatures") continue;
    const previous = model.blocks[index - 1];
    if (previous?.kind !== "paragraph") continue;
    const paragraphNode = content[index - 1];
    content.splice(index - 1, 2, {
      stack: [paragraphNode, content[index]],
      unbreakable: true,
    });
  }

  const definition: Record<string, unknown> = {
    pageSize: "A4",
    pageMargins: [56.7, 56.7, 56.7, 56.7],
    defaultStyle: {
      font,
      fontSize: 11.5,
      lineHeight: 1.2,
      color: "#172019",
    },
    info: {
      title: "Бланк — юридичний документ",
      author: "Бланк",
      creator: "Бланк",
      producer: "Бланк",
    },
    content,
  };

  return pdfMake.createPdf(definition).getBlob();
}
