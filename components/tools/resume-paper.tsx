/* eslint-disable @next/next/no-img-element */
"use client";

import type { CSSProperties } from "react";
import {
  RESUME_LABELS,
  type ResumeData,
  type ResumeLabels,
  type ResumeSectionKey,
} from "@/lib/resume";
import { cn } from "@/lib/utils";

type Unit = { section: ResumeSectionKey; index?: number; height: number };

function textLines(text: string, chars: number): number {
  return Math.max(1, Math.ceil(text.replace(/\s+/g, " ").trim().length / chars));
}

function resumeUnits(resume: ResumeData): Unit[] {
  const innerWidth = 210 - resume.margin * 2;
  const chars = Math.max(28, Math.floor(innerWidth / (resume.fontSize * 0.3528 * 0.53)));
  const line = resume.fontSize * 0.3528 * resume.lineHeight;
  const gap = resume.density === "compact" ? 1.2 : resume.density === "airy" ? 2.6 : 1.8;
  const heading = line * 1.7 + gap;
  const units: Unit[] = [];

  units.push({ section: "contacts", height: line * 3.4 });

  if (resume.visible.profile && resume.profile.trim()) {
    units.push({ section: "profile", height: heading + textLines(resume.profile, chars) * line + gap });
  }

  if (resume.visible.experience) {
    resume.experience.forEach((item, index) => {
      const achievements = item.achievements.split("\n").filter(Boolean);
      const height =
        (index === 0 ? heading : gap * 0.4) +
        line * 1.55 +
        (item.description ? textLines(item.description, chars) * line : 0) +
        achievements.reduce((sum, row) => sum + Math.max(1, Math.ceil(row.length / (chars - 2))) * line, 0) +
        gap;
      units.push({ section: "experience", index, height });
    });
    if (resume.experience.length === 0) units.push({ section: "experience", height: heading + line });
  }

  if (resume.visible.education) {
    resume.education.forEach((item, index) => {
      const height =
        (index === 0 ? heading : gap * 0.35) +
        line * 2.3 +
        (item.degree ? textLines(item.degree, chars) * line : 0) +
        gap;
      units.push({ section: "education", index, height });
    });
    if (resume.education.length === 0) units.push({ section: "education", height: heading + line });
  }

  if (resume.visible.skills && resume.skills.length > 0) {
    units.push({
      section: "skills",
      height: heading + Math.max(1, Math.ceil(resume.skills.map((item) => item.name).join(" · ").length / chars)) * line + gap,
    });
  }

  if (resume.visible.languages && resume.languages.length > 0) {
    units.push({
      section: "languages",
      height: heading + Math.max(1, Math.ceil(resume.languages.map((item) => `${item.name} — ${item.level}`).join(" · ").length / chars)) * line + gap,
    });
  }

  if (resume.visible.certificates && resume.certificates.length > 0) {
    units.push({ section: "certificates", height: heading + resume.certificates.length * line * 1.25 + gap });
  }

  if (resume.visible.projects && resume.projects.length > 0) {
    units.push({
      section: "projects",
      height:
        heading +
        resume.projects.reduce(
          (sum, item) => sum + line * 1.35 + textLines(item.description, chars) * line + gap,
          0,
        ),
    });
  }

  return units.filter((unit) => {
    if (unit.section === "contacts") return true;
    return resume.visible[unit.section];
  });
}

function paginate(resume: ResumeData): Unit[][] {
  const pageHeight = 297 - resume.margin * 2 - 8;
  const pages: Unit[][] = [[]];
  let used = 0;
  for (const unit of resumeUnits(resume)) {
    if (pages[pages.length - 1].length > 0 && used + unit.height > pageHeight) {
      pages.push([]);
      used = 0;
    }
    pages[pages.length - 1].push(unit);
    used += unit.height;
  }
  return pages;
}

function SectionHeading({ label, resume }: { label: string; resume: ResumeData }) {
  const classic = resume.template === "classic";
  return (
    <div
      className={cn("mb-1 flex items-center gap-2", classic && "justify-center text-center")}
      style={{ color: resume.template === "modern" ? resume.accent : "var(--doc-ink)" }}
    >
      <h3
        className="font-bold uppercase"
        style={{
          fontSize: "0.86em",
          letterSpacing: resume.template === "compact" ? "0.08em" : "0.14em",
          borderBottom: classic ? `1px solid ${resume.accent}` : undefined,
          paddingBottom: classic ? "0.2em" : undefined,
        }}
      >
        {label}
      </h3>
      {resume.template !== "classic" && (
        <span className="h-px flex-1" style={{ backgroundColor: resume.accent, opacity: 0.35 }} aria-hidden="true" />
      )}
    </div>
  );
}

function ContactHeader({ resume }: { resume: ResumeData }) {
  const labels = RESUME_LABELS[resume.language];
  const { contact } = resume;
  const meta = [contact.city, contact.phone, contact.email, contact.website].filter(Boolean);
  const centered = resume.template === "classic";
  const modern = resume.template === "modern";

  return (
    <div
      className={cn("flex gap-4", centered ? "flex-col items-center text-center" : "items-start justify-between")}
    >
      <div className={cn("min-w-0", centered && "w-full")}>
        <h2
          className="font-extrabold leading-[1.05]"
          style={{
            fontSize: modern ? "2.15em" : "1.85em",
            letterSpacing: modern ? "-0.02em" : "0.01em",
            color: modern ? resume.accent : "var(--doc-ink)",
          }}
        >
          {contact.fullName || "________________"}
        </h2>
        {contact.headline && (
          <p className="mt-1 font-bold leading-snug" style={{ fontSize: "1.02em", color: "var(--doc-soft)" }}>
            {contact.headline}
          </p>
        )}
        {meta.length > 0 && (
          <p
            className={cn("mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-[0.86em] leading-relaxed", centered && "justify-center")}
            style={{ color: "var(--doc-muted)" }}
          >
            {meta.map((item, index) => (
              <span key={`${index}-${item}`} className="inline-flex items-center gap-2">
                {index > 0 && <span aria-hidden="true" style={{ color: resume.accent }}>·</span>}
                <span>{item}</span>
              </span>
            ))}
          </p>
        )}
        <span className="sr-only">
          {labels.phone}, {labels.email}, {labels.city}
        </span>
      </div>
      {resume.photo && resume.photoData && (
        <img
          src={resume.photoData}
          alt={contact.fullName}
          className="size-[22mm] shrink-0 rounded-full border object-cover"
          style={{ borderColor: resume.accent }}
        />
      )}
    </div>
  );
}

function ExperienceItem({ resume, index }: { resume: ResumeData; index: number }) {
  const item = resume.experience[index];
  if (!item) return null;
  const labels = RESUME_LABELS[resume.language];
  const end = item.current ? labels.present : item.end;
  return (
    <div className="break-inside-avoid" style={{ marginTop: index === 0 ? "0.25em" : "0.55em" }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-bold" style={{ fontSize: "1em" }}>{item.role || "—"}</p>
        <p className="text-[0.86em] tabular-nums" style={{ color: "var(--doc-muted)" }}>
          {[item.start, end].filter(Boolean).join(" — ")}
        </p>
      </div>
      <p className="font-bold text-[0.92em]" style={{ color: resume.accent }}>{item.company}</p>
      {item.description && <p className="mt-0.5 leading-[inherit]">{item.description}</p>}
      {item.achievements.trim() && (
        <ul className="mt-1 list-disc space-y-0.5 pl-[1.1em]">
          {item.achievements.split("\n").filter(Boolean).map((row, rowIndex) => (
            <li key={`${rowIndex}-${row}`}>{row}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EducationItem({ resume, index }: { resume: ResumeData; index: number }) {
  const item = resume.education[index];
  if (!item) return null;
  return (
    <div className="break-inside-avoid" style={{ marginTop: index === 0 ? "0.2em" : "0.45em" }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-bold">{item.institution}</p>
        <p className="text-[0.86em] tabular-nums" style={{ color: "var(--doc-muted)" }}>
          {[item.start, item.end].filter(Boolean).join(" — ")}
        </p>
      </div>
      <p>{item.degree}</p>
    </div>
  );
}

function SectionBody({ pageUnits, resume, labels }: { pageUnits: Unit[]; resume: ResumeData; labels: ResumeLabels }) {
  const sections = pageUnits.map((unit) => unit.section).filter((key, index, all) => key !== "contacts" && all.indexOf(key) === index);
  return (
    <>
      {sections.map((section) => (
        <section key={section} className="mt-[0.9em] first:mt-[1.1em] break-inside-avoid">
          <SectionHeading label={labels[section]} resume={resume} />
          {section === "profile" && (
            <p className="text-justify hyphens-auto leading-[inherit]">{resume.profile}</p>
          )}
          {section === "experience" &&
            pageUnits.filter((unit) => unit.section === "experience").map((unit) => (
              <ExperienceItem key={`exp-${unit.index}`} resume={resume} index={unit.index ?? 0} />
            ))}
          {section === "education" &&
            pageUnits.filter((unit) => unit.section === "education").map((unit) => (
              <EducationItem key={`edu-${unit.index}`} resume={resume} index={unit.index ?? 0} />
            ))}
          {section === "skills" && (
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {resume.skills.map((item) => (
                <span key={item.id} className="inline-flex items-baseline gap-1">
                  <span>{item.name}</span>
                  {item.level && <span className="text-[0.8em]" style={{ color: "var(--doc-muted)" }}>{item.level}</span>}
                </span>
              ))}
            </div>
          )}
          {section === "languages" && (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {resume.languages.map((item) => (
                <span key={item.id}>
                  <strong className="font-bold">{item.name}</strong>
                  {item.level && <span className="text-[0.86em]" style={{ color: "var(--doc-muted)" }}> — {item.level}</span>}
                </span>
              ))}
            </div>
          )}
          {section === "certificates" && (
            <ul className="space-y-0.5">
              {resume.certificates.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-x-3">
                  <span>{item.name}{item.issuer ? `, ${item.issuer}` : ""}</span>
                  <span className="text-[0.86em] tabular-nums" style={{ color: "var(--doc-muted)" }}>{item.year}</span>
                </li>
              ))}
            </ul>
          )}
          {section === "projects" && (
            <div className="space-y-1">
              {resume.projects.map((item) => (
                <div key={item.id}>
                  <p className="font-bold">{item.name}{item.role ? ` · ${item.role}` : ""}</p>
                  {item.description && <p>{item.description}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </>
  );
}

export function ResumePaper({ resume, label }: { resume: ResumeData; label: string }) {
  const labels = RESUME_LABELS[resume.language];
  const pages = paginate(resume);
  const style = {
    "--resume-accent": resume.accent,
    padding: `${resume.margin}mm`,
    fontSize: `${resume.fontSize}pt`,
    lineHeight: String(resume.lineHeight),
    fontFamily:
      resume.font === "serif"
        ? '"PT Serif", Georgia, "Times New Roman", serif'
        : '"PT Sans", "Segoe UI", Arial, sans-serif',
  } as CSSProperties;

  return (
    <div className="space-y-4" role="region" aria-label={label}>
      {pages.map((pageUnits, pageIndex) => (
        <div key={pageIndex} className="relative">
          <div className={cn("resume-paper a4-paper", `resume-${resume.template}`)} style={style} lang={resume.language}>
            {resume.template === "modern" && (
              <span className="absolute inset-x-0 top-0 h-[3mm]" style={{ backgroundColor: resume.accent }} aria-hidden="true" />
            )}
            <div className="doc-body flex h-full flex-col overflow-hidden">
              {pageIndex === 0 && (
                <header className={cn(resume.template === "modern" && "pt-[2mm]")}>
                  <ContactHeader resume={resume} />
                  {resume.template === "compact" && <hr className="mt-2" style={{ borderColor: resume.accent, opacity: 0.5 }} />}
                </header>
              )}
              <SectionBody pageUnits={pageUnits} resume={resume} labels={labels} />
              <footer className="mt-auto flex items-center justify-between pt-2 text-[0.68em]" style={{ color: "var(--doc-muted)" }}>
                <span>{resume.contact.fullName}</span>
                <span>{labels.page} {pageIndex + 1} / {pages.length}</span>
              </footer>
            </div>
          </div>
          <p className="mt-1 text-center text-[12px] font-bold text-ink-muted">A4 · {pageIndex + 1} / {pages.length}</p>
        </div>
      ))}
    </div>
  );
}
