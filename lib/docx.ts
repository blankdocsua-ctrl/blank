"use client";

import {
  AlignmentType,
  Document,
  LineRuleType,
  Packer,
  Paragraph,
  TextRun,
  convertMillimetersToTwip,
} from "docx";
import type { DocumentBlock, DocumentModel } from "@/lib/templates";

const FONT = "Times New Roman";
const BODY_SIZE = 24; // 12 pt у половинних пунктах
const TITLE_SIZE = 28; // 14 pt
const LINE = 324; // 1,35 інтервалу
const MARGIN = convertMillimetersToTwip(20);

function blockToParagraphs(block: DocumentBlock, keepWithNext = false): Paragraph[] {
  switch (block.kind) {
    case "title":
      return [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: keepWithNext,
          spacing: { after: 160, line: 300, lineRule: LineRuleType.AUTO },
          children: [
            new TextRun({ text: block.text, bold: true, size: TITLE_SIZE, font: FONT, characterSpacing: 12 }),
          ],
        }),
      ];
    case "meta":
      return [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          keepNext: keepWithNext,
          spacing: { after: 240 },
          children: [new TextRun({ text: block.text, size: BODY_SIZE, font: FONT })],
        }),
      ];
    case "header":
      return block.lines.map(
        (line, index) =>
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            keepNext: keepWithNext || index < block.lines.length - 1,
            spacing: {
              after: index === block.lines.length - 1 ? 260 : 0,
              line: 300,
              lineRule: LineRuleType.AUTO,
            },
            children: [new TextRun({ text: line, size: BODY_SIZE, font: FONT })],
          }),
      );
    case "paragraph":
      return [
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          keepNext: keepWithNext,
          indent: { firstLine: 420 },
          spacing: { after: 160, line: LINE, lineRule: LineRuleType.AUTO },
          children: [new TextRun({ text: block.text, size: BODY_SIZE, font: FONT })],
        }),
      ];
    case "signatures":
      return [
        ...(block.lead
          ? [
              new Paragraph({
                keepNext: true,
                spacing: { before: 420, after: 120 },
                children: [
                  new TextRun({ text: block.lead, bold: true, size: BODY_SIZE, font: FONT }),
                ],
              }),
            ]
          : []),
        ...block.items.map(
          (item, index) =>
            new Paragraph({
              keepNext: index < block.items.length - 1,
              keepLines: true,
              spacing: { before: block.lead ? 0 : 480, after: 180, line: 300, lineRule: LineRuleType.AUTO },
              children: [
                new TextRun({ text: item.text, size: BODY_SIZE, font: FONT }),
                ...(item.hint
                  ? [
                      new TextRun({
                        text: ` ${item.hint}`,
                        italics: true,
                        size: 20,
                        color: "59625b",
                        font: FONT,
                      }),
                    ]
                  : []),
              ],
            }),
        ),
      ];
    default:
      return [];
  }
}

export async function generateDocxBlob(model: DocumentModel): Promise<Blob> {
  // Останній абзац тримаємо разом із підписами, щоб підпис не висів окремо.
  const children = model.blocks.flatMap((block, index) => {
    const next = model.blocks[index + 1];
    const keepWithNext = next?.kind === "signatures";
    return blockToParagraphs(block, keepWithNext);
  });

  const document = new Document({
    creator: "Бланк",
    title: "Бланк — юридичний документ",
    description: "Документ створено на сайті Бланк",
    styles: {
      default: {
        document: {
          run: { font: FONT, size: BODY_SIZE, color: "172019" },
          paragraph: {
            spacing: { line: LINE, after: 160, lineRule: LineRuleType.AUTO },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(document);
}
