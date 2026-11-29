import type { DocumentModel } from "@/lib/templates";
import { documentToText } from "@/lib/templates";

export type ExportFormat = "pdf" | "docx" | "txt" | "rtf" | "html" | "odt";

/** Єдиний перелік форматів для меню завантаження й перевірок. */
export const EXPORT_FORMATS: ExportFormat[] = ["pdf", "docx", "txt", "rtf", "html", "odt"];

export const EXPORT_MIME: Record<ExportFormat, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain;charset=utf-8",
  rtf: "application/rtf",
  html: "text/html;charset=utf-8",
  odt: "application/vnd.oasis.opendocument.text",
};

export function documentToTxt(model: DocumentModel): string {
  return documentToText(model);
}

/** RTF без зовнішніх бібліотек: кирилиця через \uN?, A4, поля 20 мм. */
export function documentToRtf(model: DocumentModel): string {
  const escape = (value: string): string => {
    let out = "";
    for (let index = 0; index < value.length; index += 1) {
      const code = value.charCodeAt(index);
      const char = value[index];
      if (char === "\\" || char === "{" || char === "}") out += `\\${char}`;
      else if (code === 10) out += "\\par\n";
      else if (code >= 32 && code < 127) out += char;
      else {
        const signed = code > 32767 ? code - 65536 : code;
        out += `\\u${signed}?`;
      }
    }
    return out;
  };

  const body: string[] = [];
  for (const block of model.blocks) {
    switch (block.kind) {
      case "title":
        body.push(`\\pard\\qc\\b\\fs27 ${escape(block.text)}\\b0\\par`);
        break;
      case "meta":
        body.push(`\\pard\\qr\\fs23 ${escape(block.text)}\\par`);
        break;
      case "header":
        for (const line of block.lines) body.push(`\\pard\\qr\\fs23 ${escape(line)}\\par`);
        body.push("\\pard\\par");
        break;
      case "paragraph":
        body.push(`\\pard\\qj\\fi567\\fs23\\sl276\\slmult1 ${escape(block.text)}\\par`);
        break;
      case "signatures":
        body.push("\\pard\\par");
        if (block.lead) body.push(`\\pard\\b\\fs23 ${escape(block.lead)}\\b0\\par`);
        for (const item of block.items) {
          body.push(`\\pard\\fs23 ${escape(item.text)}${item.hint ? ` \\i ${escape(item.hint)}\\i0` : ""}\\par`);
        }
        break;
      default:
        break;
    }
  }

  return [
    "{\\rtf1\\ansi\\ansicpg1251\\deff0",
    "{\\fonttbl{\\f0\\froman\\fcharset204 Times New Roman;}{\\f1\\froman\\fcharset204 PT Serif;}}",
    "\\paperw11906\\paperh16838\\margl1134\\margr1134\\margt1134\\margb1134",
    "\\f1\\fs23",
    ...body,
    "}",
  ].join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Самодостатній HTML: один файл, стилі всередині, готовий до друку. */
export function documentToHtml(model: DocumentModel): string {
  const title = model.blocks.find((block) => block.kind === "title");
  const titleText = title?.kind === "title" ? title.text : "Документ";
  const body: string[] = [];

  for (const block of model.blocks) {
    switch (block.kind) {
      case "title":
        body.push(`<h1 class="doc-title">${escapeHtml(block.text)}</h1>`);
        break;
      case "meta":
        body.push(`<p class="doc-meta">${escapeHtml(block.text)}</p>`);
        break;
      case "header":
        body.push(
          `<div class="doc-header">${block.lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>`,
        );
        break;
      case "paragraph":
        body.push(`<p class="doc-paragraph">${escapeHtml(block.text)}</p>`);
        break;
      case "signatures":
        body.push(
          `<div class="doc-signatures">${block.lead ? `<p class="doc-lead">${escapeHtml(block.lead)}</p>` : ""}${block.items
            .map(
              (item) =>
                `<p>${escapeHtml(item.text)}${item.hint ? ` <span class="doc-hint">${escapeHtml(item.hint)}</span>` : ""}</p>`,
            )
            .join("")}</div>`,
        );
        break;
      default:
        break;
    }
  }

  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(titleText)}</title>
<style>
  @page { size: A4; margin: 20mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body {
    color: #141f2e;
    font-family: "PT Serif", Georgia, "Times New Roman", serif;
    font-size: 11.5pt;
    line-height: 1.2;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .doc-title {
    margin: 0 0 6pt;
    font-size: 13.5pt;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-align: center;
  }
  .doc-meta { margin: 0 0 10pt; text-align: right; color: #37455a; }
  .doc-header { margin: 0 0 12pt; text-align: right; color: #37455a; }
  .doc-header p { margin: 0; }
  .doc-paragraph {
    margin: 0 0 7pt;
    text-align: justify;
    text-indent: 1.25em;
    hyphens: auto;
    overflow-wrap: anywhere;
  }
  .doc-signatures { margin-top: 18pt; break-inside: avoid; page-break-inside: avoid; }
  .doc-lead { margin: 0 0 6pt; font-weight: 700; }
  .doc-signatures p { margin: 0 0 8pt; }
  .doc-hint { font-size: 8pt; font-style: italic; color: #556680; }
  @media screen {
    body { max-width: 210mm; margin: 0 auto; padding: 20mm; }
    @page { margin: 0; }
  }
  @media print { body { max-width: none; padding: 0; } }
</style>
</head>
<body>
${body.join("\n")}
</body>
</html>`;
}

export function generateTxtBlob(model: DocumentModel): Blob {
  // BOM допомагає Windows-редакторам одразу показати кирилицю; файл лишається UTF-8.
  return new Blob([`\uFEFF${documentToTxt(model)}\r\n`], { type: EXPORT_MIME.txt });
}

export function generateRtfBlob(model: DocumentModel): Blob {
  return new Blob([documentToRtf(model)], { type: EXPORT_MIME.rtf });
}

export function generateHtmlBlob(model: DocumentModel): Blob {
  return new Blob([documentToHtml(model)], { type: EXPORT_MIME.html });
}

/* ── ODT ──────────────────────────────────────────────────────────────────
   ODT — це ZIP із XML. Щоб не тягнути важку бібліотеку, пишемо мінімальний
   ZIP без стиснення (store). Такі файли відкривають LibreOffice, Word і Google Docs. */

type ZipEntry = { name: string; data: Uint8Array };

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let index = 0; index < data.length; index += 1) {
    crc = CRC_TABLE[(crc ^ data[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true); // імена в UTF-8
    view.setUint16(8, 0, true); // store
    view.setUint16(10, 0, true);
    view.setUint16(12, 0, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, entry.data.length, true);
    view.setUint32(22, entry.data.length, true);
    view.setUint16(26, name.length, true);
    view.setUint16(28, 0, true);
    local.set(name, 30);

    parts.push(local, entry.data);

    const dir = new Uint8Array(46 + name.length);
    const dirView = new DataView(dir.buffer);
    dirView.setUint32(0, 0x02014b50, true);
    dirView.setUint16(4, 20, true);
    dirView.setUint16(6, 20, true);
    dirView.setUint16(8, 0x0800, true);
    dirView.setUint16(10, 0, true);
    dirView.setUint16(12, 0, true);
    dirView.setUint16(14, 0, true);
    dirView.setUint32(16, crc, true);
    dirView.setUint32(20, entry.data.length, true);
    dirView.setUint32(24, entry.data.length, true);
    dirView.setUint16(28, name.length, true);
    dirView.setUint16(30, 0, true);
    dirView.setUint16(32, 0, true);
    dirView.setUint16(34, 0, true);
    dirView.setUint16(36, 0, true);
    dirView.setUint32(38, 0, true);
    dirView.setUint32(42, offset, true);
    dir.set(name, 46);
    central.push(dir);

    offset += local.length + entry.data.length;
  }

  const centralSize = central.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);

  // Uint8Array у TypeScript 5.9 має ширший тип буфера, ніж очікує BlobPart.
  return new Blob([...parts, ...central, end] as unknown as BlobPart[], { type: EXPORT_MIME.odt });
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function odtParagraph(text: string, style: string): string {
  return `<text:p text:style-name="${style}">${escapeXml(text)}</text:p>`;
}

export function documentToOdtParts(model: DocumentModel): ZipEntry[] {
  const encoder = new TextEncoder();
  const body: string[] = [];

  for (const block of model.blocks) {
    switch (block.kind) {
      case "title":
        body.push(odtParagraph(block.text, "Title"));
        break;
      case "meta":
        body.push(odtParagraph(block.text, "Meta"));
        break;
      case "header":
        for (const line of block.lines) body.push(odtParagraph(line, "Meta"));
        body.push(odtParagraph("", "Gap"));
        break;
      case "paragraph":
        body.push(odtParagraph(block.text, "Body"));
        break;
      case "signatures":
        if (block.lead) body.push(odtParagraph(block.lead, "Lead"));
        for (const item of block.items) {
          body.push(odtParagraph(item.hint ? `${item.text} ${item.hint}` : item.text, "Signature"));
        }
        break;
      default:
        break;
    }
  }

  const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content
  xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
  xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
  xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"
  xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"
  office:version="1.2">
<office:font-face-decls>
  <style:font-face style:name="PT Serif" svg:font-family="'PT Serif', Georgia, 'Times New Roman', serif"/>
</office:font-face-decls>
<office:automatic-styles>
  <style:style style:name="Title" style:family="paragraph">
    <style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.21cm"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="13.5pt" fo:font-weight="bold"/>
  </style:style>
  <style:style style:name="Meta" style:family="paragraph">
    <style:paragraph-properties fo:text-align="end" fo:margin-bottom="0.18cm"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="11.5pt" fo:color="#37455a"/>
  </style:style>
  <style:style style:name="Gap" style:family="paragraph">
    <style:paragraph-properties fo:margin-bottom="0.2cm"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="11.5pt"/>
  </style:style>
  <style:style style:name="Body" style:family="paragraph">
    <style:paragraph-properties fo:text-align="justify" fo:text-indent="1.25cm" fo:margin-bottom="0.25cm" fo:line-height="120%"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="11.5pt"/>
  </style:style>
  <style:style style:name="Lead" style:family="paragraph">
    <style:paragraph-properties fo:margin-top="0.63cm" fo:margin-bottom="0.21cm"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="11.5pt" fo:font-weight="bold"/>
  </style:style>
  <style:style style:name="Signature" style:family="paragraph">
    <style:paragraph-properties fo:margin-bottom="0.28cm"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="10pt" fo:color="#37455a"/>
  </style:style>
</office:automatic-styles>
<office:body>
<office:text>
${body.join("\n")}
</office:text>
</office:body>
</office:document-content>`;

  const styles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles
  xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
  xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0"
  xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"
  office:version="1.2">
<office:font-face-decls>
  <style:font-face style:name="PT Serif" svg:font-family="'PT Serif', Georgia, 'Times New Roman', serif"/>
</office:font-face-decls>
<office:styles>
  <style:default-style style:family="paragraph">
    <style:paragraph-properties fo:line-height="120%"/>
    <style:text-properties style:font-name="PT Serif" fo:font-size="11.5pt" fo:color="#141f2e"/>
  </style:default-style>
</office:styles>
<office:automatic-styles>
  <style:page-layout style:name="pm1">
    <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm"
      fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"
      style:print-orientation="portrait"/>
  </style:page-layout>
</office:automatic-styles>
<office:master-styles>
  <style:master-page style:name="Standard" style:page-layout-name="pm1"/>
</office:master-styles>
</office:document-styles>`;

  const meta = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta
  xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0"
  office:version="1.2">
<office:meta>
  <meta:generator>Бланк</meta:generator>
  <meta:title>Бланк — юридичний документ</meta:title>
</office:meta>
</office:document-meta>`;

  const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="application/vnd.oasis.opendocument.text"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;

  return [
    { name: "mimetype", data: encoder.encode("application/vnd.oasis.opendocument.text") },
    { name: "content.xml", data: encoder.encode(content) },
    { name: "styles.xml", data: encoder.encode(styles) },
    { name: "meta.xml", data: encoder.encode(meta) },
    { name: "META-INF/manifest.xml", data: encoder.encode(manifest) },
  ];
}

export function generateOdtBlob(model: DocumentModel): Blob {
  return zipStore(documentToOdtParts(model));
}
