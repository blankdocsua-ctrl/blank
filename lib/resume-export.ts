"use client";

import {
  RESUME_LABELS,
  type CoverLetterData,
  type ResumeData,
  type ResumeSectionKey,
} from "@/lib/resume";
import { ensurePdfFont, getPdfMake } from "@/lib/pdf-fonts";

type PdfNode = Record<string, unknown>;

const ACCENT_FALLBACK = "#0f766e";

function safeColor(value: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : ACCENT_FALLBACK;
}

function docDate(iso: string, language: string): string {
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(language === "uk" ? "uk-UA" : language === "en" ? "en-GB" : "pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function pdfText(text: string, size: number, color: string, extra: PdfNode = {}): PdfNode {
  return { text, fontSize: size, color, ...extra };
}

function contactLine(resume: ResumeData): string {
  return [resume.contact.city, resume.contact.phone, resume.contact.email, resume.contact.website]
    .filter(Boolean)
    .join("  ·  ");
}

function sectionHeading(label: string, resume: ResumeData, size: number): PdfNode {
  return {
    columns: [
      {
        text: label.toUpperCase(),
        bold: true,
        fontSize: size * 0.86,
        color: resume.template === "modern" ? safeColor(resume.accent) : "#1b2432",
        characterSpacing: 0.7,
        width: "auto",
      },
      ...(resume.template === "classic"
        ? []
        : [
            {
              canvas: [
                {
                  type: "line",
                  x1: 6,
                  y1: 5,
                  x2: 460,
                  y2: 5,
                  lineWidth: 0.6,
                  lineColor: safeColor(resume.accent),
                },
              ],
              width: "*",
            },
          ]),
    ],
    columnGap: 8,
    margin: [0, resume.density === "compact" ? 5 : 9, 0, 3],
  };
}

function pdfSection(resume: ResumeData, section: ResumeSectionKey, size: number, gap: number): PdfNode[] {
  const labels = RESUME_LABELS[resume.language];
  if (section === "contacts") return [];
  if (section === "profile") {
    return [
      {
        unbreakable: true,
        stack: [
          sectionHeading(labels.profile, resume, size),
          pdfText(resume.profile, size, "#334155", { alignment: "justify", lineHeight: resume.lineHeight }),
        ],
      },
    ];
  }
  if (section === "experience") {
    const entries = resume.experience.map((item) => {
      const end = item.current ? labels.present : item.end;
      return {
        unbreakable: true,
        stack: [
          {
            columns: [
              pdfText(item.role || "—", size, "#1b2432", { bold: true }),
              pdfText([item.start, end].filter(Boolean).join(" — "), size * 0.84, "#5b6577", {
                alignment: "right",
              }),
            ],
            columnGap: 8,
          },
          pdfText(item.company, size * 0.92, safeColor(resume.accent), { bold: true, margin: [0, 0, 0, 2] }),
          ...(item.description
            ? [pdfText(item.description, size, "#334155", { lineHeight: resume.lineHeight })]
            : []),
          ...item.achievements
            .split("\n")
            .filter(Boolean)
            .map((row) => ({
              text: row,
              fontSize: size,
              color: "#334155",
              lineHeight: resume.lineHeight,
              margin: [7, 1, 0, 0],
              markerColor: safeColor(resume.accent),
            })),
        ],
        margin: [0, 1, 0, gap],
      };
    });
    if (entries.length === 0) {
      return [{ unbreakable: true, stack: [sectionHeading(labels.experience, resume, size), pdfText("—", size, "#5b6577")] }];
    }
    return [{ unbreakable: true, stack: [sectionHeading(labels.experience, resume, size), entries[0]] }, ...entries.slice(1)];
  }
  if (section === "education") {
    const entries = resume.education.map((item) => ({
      unbreakable: true,
      stack: [
        {
          columns: [
            pdfText(item.institution, size, "#1b2432", { bold: true }),
            pdfText([item.start, item.end].filter(Boolean).join(" — "), size * 0.84, "#5b6577", { alignment: "right" }),
          ],
          columnGap: 8,
        },
        pdfText(item.degree, size * 0.94, "#334155"),
      ],
      margin: [0, 1, 0, gap],
    }));
    return [{ unbreakable: true, stack: [sectionHeading(labels.education, resume, size), ...(entries[0] ? [entries[0]] : [])] }, ...entries.slice(1)];
  }
  if (section === "skills") {
    return [
      {
        unbreakable: true,
        stack: [
          sectionHeading(labels.skills, resume, size),
          {
            text: resume.skills.map((item) => `${item.name}${item.level ? ` — ${item.level}` : ""}`).join("   ·   "),
            fontSize: size,
            color: "#334155",
            lineHeight: resume.lineHeight,
          },
        ],
      },
    ];
  }
  if (section === "languages") {
    return [
      {
        unbreakable: true,
        stack: [
          sectionHeading(labels.languages, resume, size),
          {
            text: resume.languages.map((item) => `${item.name} — ${item.level}`).join("   ·   "),
            fontSize: size,
            color: "#334155",
          },
        ],
      },
    ];
  }
  if (section === "certificates") {
    return [
      {
        unbreakable: true,
        stack: [
          sectionHeading(labels.certificates, resume, size),
          ...resume.certificates.map((item) => ({
            columns: [
              pdfText(`${item.name}${item.issuer ? `, ${item.issuer}` : ""}`, size, "#334155"),
              pdfText(item.year, size * 0.84, "#5b6577", { alignment: "right" }),
            ],
            columnGap: 8,
            margin: [0, 1, 0, 1],
          })),
        ],
      },
    ];
  }
  return [
    {
      unbreakable: true,
      stack: [
        sectionHeading(labels.projects, resume, size),
        ...resume.projects.map((item) => ({
          stack: [
            pdfText(`${item.name}${item.role ? ` · ${item.role}` : ""}`, size, "#1b2432", { bold: true }),
            ...(item.description ? [pdfText(item.description, size, "#334155", { lineHeight: resume.lineHeight })] : []),
          ],
          margin: [0, 1, 0, gap],
        })),
      ],
    },
  ];
}

export async function generateResumePdf(resume: ResumeData): Promise<Blob> {
  const font = await ensurePdfFont(resume.font);
  const pdfMake = await getPdfMake();
  const accent = safeColor(resume.accent);
  const size = resume.fontSize;
  const gap = resume.density === "compact" ? 3 : resume.density === "airy" ? 8 : 5;
  const labels = RESUME_LABELS[resume.language];
  const header: PdfNode = {
    unbreakable: true,
    columns: [
      {
        width: "*",
        stack: [
          pdfText(resume.contact.fullName || "________________", resume.template === "modern" ? size * 2.1 : size * 1.9, resume.template === "modern" ? accent : "#1b2432", {
            bold: true,
            alignment: resume.template === "classic" ? "center" : "left",
            lineHeight: 1.06,
          }),
          ...(resume.contact.headline
            ? [pdfText(resume.contact.headline, size * 1.02, "#334155", { bold: true, alignment: resume.template === "classic" ? "center" : "left", margin: [0, 2, 0, 0] })]
            : []),
          ...(contactLine(resume)
            ? [pdfText(contactLine(resume), size * 0.84, "#5b6577", { alignment: resume.template === "classic" ? "center" : "left", margin: [0, 4, 0, 0] })]
            : []),
        ],
      },
      ...(resume.photo && resume.photoData
        ? [{ image: resume.photoData, width: 54, height: 54, margin: [14, 0, 0, 0], borderRadius: 27 }]
        : []),
    ],
    columnGap: 12,
    margin: [0, 0, 0, resume.template === "compact" ? 5 : 9],
  };

  const content: PdfNode[] = [header];
  if (resume.template !== "classic") {
    content.push({
      canvas: [{ type: "line", x1: 0, y1: 0, x2: 450, y2: 0, lineWidth: 1.1, lineColor: accent }],
      margin: [0, 0, 0, 2],
    });
  }
  for (const section of resume.order) {
    if (!resume.visible[section]) continue;
    if (section === "profile" && !resume.profile.trim()) continue;
    content.push(...pdfSection(resume, section, size, gap));
  }

  const margin = resume.margin * 2.83465;
  const definition: Record<string, unknown> = {
    pageSize: "A4",
    pageMargins: [margin, margin, margin, margin + 10],
    defaultStyle: {
      font,
      fontSize: size,
      lineHeight: resume.lineHeight,
      color: "#1b2432",
    },
    info: {
      title: `${resume.contact.fullName || labels.resume} — ${labels.resume}`,
      author: resume.contact.fullName || "Бланк",
      creator: "Бланк",
      producer: "Бланк",
    },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        { text: resume.contact.fullName, fontSize: size * 0.74, color: "#5b6577", margin: [margin, 0, 0, 0] },
        { text: `${labels.page} ${currentPage} / ${pageCount}`, fontSize: size * 0.74, color: "#5b6577", alignment: "right", margin: [0, 0, margin, 0] },
      ],
    }),
    content,
  };
  return pdfMake.createPdf(definition).getBlob();
}

export async function generateResumeDocx(resume: ResumeData): Promise<Blob> {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Packer,
    Paragraph,
    TextRun,
    convertMillimetersToTwip,
  } = await import("docx");
  const accent = safeColor(resume.accent).replace("#", "");
  const font = resume.font === "serif" ? "Times New Roman" : "Arial";
  const half = Math.round(resume.fontSize * 2);
  const line = Math.round(240 * resume.lineHeight);
  const gap = resume.density === "compact" ? 40 : resume.density === "airy" ? 110 : 70;
  const labels = RESUME_LABELS[resume.language];
  const children: InstanceType<typeof Paragraph>[] = [];
  const run = (text: string, options: Record<string, unknown> = {}) =>
    new TextRun({ text, font, size: half, ...options });
  const paragraph = (text: string, options: Record<string, unknown> = {}) =>
    new Paragraph({
      spacing: { after: gap, line },
      ...options,
      children: [run(text, { color: "334155" })],
    });

  children.push(
    new Paragraph({
      alignment: resume.template === "classic" ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: 60, line: Math.round(line * 0.95) },
      children: [run(resume.contact.fullName || "________________", { bold: true, size: Math.round(half * 1.9), color: resume.template === "modern" ? accent : "1B2432" })],
    }),
  );
  if (resume.contact.headline) {
    children.push(
      new Paragraph({
        alignment: resume.template === "classic" ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 40, line },
        children: [run(resume.contact.headline, { bold: true, color: "334155" })],
      }),
    );
  }
  if (contactLine(resume)) {
    children.push(
      new Paragraph({
        alignment: resume.template === "classic" ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { after: 160, line },
        children: [run(contactLine(resume), { size: Math.round(half * 0.86), color: "5B6577" })],
      }),
    );
  }

  const heading = (text: string) =>
    new Paragraph({
      keepNext: true,
      spacing: { before: 120, after: 50, line },
      border: resume.template === "classic" ? undefined : { bottom: { color: accent, size: 4, style: BorderStyle.SINGLE, space: 2 } },
      alignment: resume.template === "classic" ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [run(text.toUpperCase(), { bold: true, color: accent, size: Math.round(half * 0.9), characterSpacing: 10 })],
    });

  for (const section of resume.order) {
    if (!resume.visible[section]) continue;
    if (section === "contacts") continue;
    if (section === "profile") {
      if (!resume.profile.trim()) continue;
      children.push(heading(labels.profile), paragraph(resume.profile, { alignment: AlignmentType.JUSTIFIED }));
    }
    if (section === "experience") {
      children.push(heading(labels.experience));
      for (const item of resume.experience) {
        children.push(
          new Paragraph({
            spacing: { after: 20, line },
            children: [
              run(item.role || "—", { bold: true }),
              run(`   ${[item.start, item.current ? labels.present : item.end].filter(Boolean).join(" — ")}`, { size: Math.round(half * 0.86), color: "5B6577" }),
            ],
          }),
          new Paragraph({ spacing: { after: 40, line }, children: [run(item.company, { bold: true, color: accent })] }),
        );
        if (item.description) children.push(paragraph(item.description));
        for (const row of item.achievements.split("\n").filter(Boolean)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30, line },
              children: [run(row)],
            }),
          );
        }
        children.push(new Paragraph({ spacing: { after: gap, line }, children: [] }));
      }
    }
    if (section === "education") {
      children.push(heading(labels.education));
      for (const item of resume.education) {
        children.push(
          new Paragraph({
            spacing: { after: 20, line },
            children: [
              run(item.institution, { bold: true }),
              run(`   ${[item.start, item.end].filter(Boolean).join(" — ")}`, { size: Math.round(half * 0.86), color: "5B6577" }),
            ],
          }),
          new Paragraph({ spacing: { after: gap, line }, children: [run(item.degree)] }),
        );
      }
    }
    if (section === "skills") {
      children.push(heading(labels.skills), paragraph(resume.skills.map((item) => `${item.name}${item.level ? ` — ${item.level}` : ""}`).join("   ·   ")));
    }
    if (section === "languages") {
      children.push(heading(labels.languages), paragraph(resume.languages.map((item) => `${item.name} — ${item.level}`).join("   ·   ")));
    }
    if (section === "certificates") {
      children.push(heading(labels.certificates));
      for (const item of resume.certificates) {
        children.push(paragraph(`${item.name}${item.issuer ? `, ${item.issuer}` : ""}${item.year ? ` — ${item.year}` : ""}`));
      }
    }
    if (section === "projects") {
      children.push(heading(labels.projects));
      for (const item of resume.projects) {
        children.push(
          new Paragraph({
            spacing: { after: 20, line },
            children: [run(`${item.name}${item.role ? ` · ${item.role}` : ""}`, { bold: true })],
          }),
          paragraph(item.description),
        );
      }
    }
  }

  const margin = convertMillimetersToTwip(resume.margin);
  const document = new Document({
    creator: "Бланк",
    title: `${resume.contact.fullName || labels.resume} — ${labels.resume}`,
    description: "Резюме створено на сайті Бланк",
    styles: {
      default: {
        document: {
          run: { font, size: half, color: "1B2432" },
          paragraph: { spacing: { line, after: gap } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: convertMillimetersToTwip(210), height: convertMillimetersToTwip(297) },
            margin: { top: margin, right: margin, bottom: margin, left: margin },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(document);
}

export async function generateLetterPdf(resume: ResumeData, letter: CoverLetterData): Promise<Blob> {
  const font = await ensurePdfFont(resume.font);
  const pdfMake = await getPdfMake();
  const labels = RESUME_LABELS[resume.language];
  const accent = safeColor(resume.accent);
  const size = 11;
  const body = letter.body
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  const content: PdfNode[] = [
    {
      columns: [
        {
          stack: [
            pdfText(resume.contact.fullName, size * 1.45, "#1b2432", { bold: true }),
            pdfText(resume.contact.headline, size * 0.88, "#5b6577"),
            pdfText(contactLine(resume), size * 0.8, "#5b6577", { margin: [0, 3, 0, 0] }),
          ],
        },
        { text: docDate(letter.date, resume.language), fontSize: size * 0.86, color: "#5b6577", alignment: "right" },
      ],
      columnGap: 20,
      margin: [0, 0, 0, 24],
    },
    {
      canvas: [{ type: "line", x1: 0, y1: 0, x2: 450, y2: 0, lineWidth: 1, lineColor: accent }],
      margin: [0, 0, 0, 18],
    },
    pdfText(labels.letterTitle, size * 1.05, accent, { bold: true, characterSpacing: 1.2, margin: [0, 0, 0, 18] }),
  ];
  const recipient = [
    letter.recipient,
    letter.position ? `${labels.letterPosition}: ${letter.position}` : "",
    letter.company ? `${labels.letterCompany}: ${letter.company}` : "",
  ].filter(Boolean);
  if (recipient.length > 0) {
    content.push({ text: recipient.join("\n"), fontSize: size * 0.9, color: "#334155", lineHeight: 1.35, margin: [0, 0, 0, 14] });
  }
  for (const part of body) {
    content.push({ text: part, fontSize: size, color: "#1b2432", alignment: "justify", lineHeight: 1.35, margin: [0, 0, 0, 10], preserveLeadingSpaces: true });
  }
  const margin = resume.margin * 2.83465;
  const definition: Record<string, unknown> = {
    pageSize: "A4",
    pageMargins: [margin, margin, margin, margin],
    defaultStyle: { font, fontSize: size, lineHeight: 1.35, color: "#1b2432" },
    info: {
      title: `${labels.letter} — ${resume.contact.fullName}`,
      author: resume.contact.fullName,
      creator: "Бланк",
      producer: "Бланк",
    },
    content,
  };
  return pdfMake.createPdf(definition).getBlob();
}

export async function generateLetterDocx(resume: ResumeData, letter: CoverLetterData): Promise<Blob> {
  const { AlignmentType, Document, Packer, Paragraph, TextRun, convertMillimetersToTwip } = await import("docx");
  const labels = RESUME_LABELS[resume.language];
  const font = resume.font === "serif" ? "Times New Roman" : "Arial";
  const size = 22;
  const accent = safeColor(resume.accent).replace("#", "");
  const kids: InstanceType<typeof Paragraph>[] = [
    new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: resume.contact.fullName, bold: true, size: 34, font })] }),
    new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: resume.contact.headline, size: 20, font, color: "5B6577" })] }),
    new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: contactLine(resume), size: 18, font, color: "5B6577" })] }),
    new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 200 }, children: [new TextRun({ text: docDate(letter.date, resume.language), size: 19, font, color: "5B6577" })] }),
    new Paragraph({
      spacing: { after: 160 },
      border: { bottom: { color: accent, size: 6, style: "single", space: 3 } },
      children: [new TextRun({ text: labels.letterTitle, bold: true, size: 24, font, color: accent, characterSpacing: 12 })],
    }),
  ];
  const recipient = [letter.recipient, letter.position, letter.company].filter(Boolean);
  if (recipient.length > 0) {
    kids.push(
      new Paragraph({
        spacing: { after: 160 },
        children: recipient.map((line, index) => new TextRun({ text: `${index ? "\n" : ""}${line}`, size: 20, font, color: "334155", break: index ? 1 : 0 })),
      }),
    );
  }
  for (const part of letter.body.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean)) {
    kids.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 140, line: 300 },
        children: [new TextRun({ text: part, size, font })],
      }),
    );
  }
  const margin = convertMillimetersToTwip(resume.margin);
  const document = new Document({
    creator: "Бланк",
    title: `${labels.letter} — ${resume.contact.fullName}`,
    description: "Супровідний лист створено на сайті Бланк",
    sections: [
      {
        properties: {
          page: {
            size: { width: convertMillimetersToTwip(210), height: convertMillimetersToTwip(297) },
            margin: { top: margin, right: margin, bottom: margin, left: margin },
          },
        },
        children: kids,
      },
    ],
  });
  return Packer.toBlob(document);
}
