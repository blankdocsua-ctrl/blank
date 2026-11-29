"use client";

import "./resume-fonts.css";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  FileDown,
  FileText,
  GripVertical,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { ResumePaper } from "@/components/tools/resume-paper";
import { BuilderShell } from "@/components/tools/builder-shell";
import { ToolField, ToolRange, ToolSwitch, useCopyFeedback } from "@/components/tools/tool-ui";
import { UndoToast } from "@/components/undo-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { downloadBlob } from "@/lib/download";
import { saveDraft, removeDraft, getDraft } from "@/lib/drafts";
import {
  RESUME_LABELS,
  buildCoverLetterBody,
  createId,
  defaultLetter,
  emptyResume,
  exampleResume,
  moveItem,
  normalizeResume,
  resumePlainText,
  type CoverLetterData,
  type ResumeData,
  type ResumeLanguage,
  type ResumeSectionKey,
} from "@/lib/resume";
import { generateLetterDocx, generateLetterPdf, generateResumeDocx, generateResumePdf } from "@/lib/resume-export";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

const RESUME_REVISION = "2026-11-12";
const LETTER_REVISION = "2026-11-12";
const RESUME_TOOL = getTool("resume") ?? { slug: "resume", category: "career" as const, icon: "id-card" as const };

type Busy = "resume-pdf" | "resume-docx" | "letter-pdf" | "letter-docx" | null;
type SaveState = "idle" | "saving" | "saved";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function updateAt<T>(items: T[], index: number, next: T): T[] {
  return items.map((item, itemIndex) => (itemIndex === index ? next : item));
}

function NativeSelect({
  id,
  value,
  onChange,
  children,
  className,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full appearance-none rounded-md border border-input bg-card px-3 pr-8 text-caption font-bold text-ink outline-none transition-colors focus:border-ring focus:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
    </div>
  );
}

function MiniSwitch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-5 w-8 shrink-0 rounded-full transition-colors", checked ? "bg-[color:var(--tool-accent)]" : "bg-input")}
    >
      <span className={cn("absolute top-0.5 size-4 rounded-full bg-card shadow-sm transition-transform", checked ? "translate-x-3.5" : "translate-x-0.5")} aria-hidden="true" />
    </button>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="flex items-center gap-2 text-micro font-extrabold uppercase tracking-[0.14em] text-ink-muted"><span className="size-1.5 rounded-full bg-[color:var(--tool-accent)]" aria-hidden="true" />{children}</h3>;
}

function LetterPaper({ resume, letter, label }: { resume: ResumeData; letter: CoverLetterData; label: string }) {
  const labels = RESUME_LABELS[resume.language];
  const date = new Intl.DateTimeFormat(resume.language === "uk" ? "uk-UA" : resume.language === "en" ? "en-GB" : "pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${letter.date || todayIso()}T12:00:00Z`));
  return (
    <div
      className="a4-paper resume-paper"
      role="region"
      aria-label={label}
      lang={resume.language}
      style={{
        padding: `${resume.margin}mm`,
        fontSize: "10.5pt",
        lineHeight: 1.45,
        fontFamily: resume.font === "serif" ? '"PT Serif", Georgia, "Times New Roman", serif' : '"PT Sans", "Segoe UI", Arial, sans-serif',
      }}
    >
      <div className="doc-body flex h-full flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[1.4em] font-bold leading-tight">{resume.contact.fullName || "________________"}</p>
            <p className="text-[0.86em]" style={{ color: "var(--doc-muted)" }}>{resume.contact.headline}</p>
            <p className="mt-1 text-[0.78em]" style={{ color: "var(--doc-muted)" }}>
              {[resume.contact.city, resume.contact.phone, resume.contact.email].filter(Boolean).join(" · ")}
            </p>
          </div>
          <p className="shrink-0 text-[0.78em]" style={{ color: "var(--doc-muted)" }}>{date}</p>
        </div>
        <hr className="my-[1.4em]" style={{ borderColor: resume.accent, opacity: 0.7 }} />
        <p className="text-[0.95em] font-bold uppercase tracking-[0.1em]" style={{ color: resume.accent }}>{labels.letterTitle}</p>
        {(letter.recipient || letter.position || letter.company) && (
          <div className="mt-[1em] text-[0.86em]" style={{ color: "var(--doc-soft)" }}>
            {letter.recipient && <p>{letter.recipient}</p>}
            {letter.position && <p>{labels.letterPosition}: {letter.position}</p>}
            {letter.company && <p>{labels.letterCompany}: {letter.company}</p>}
          </div>
        )}
        <div className="mt-[1em] space-y-[0.7em] text-justify">
          {letter.body.split(/\n\s*\n/).filter(Boolean).map((part, index) => (
            <p key={index} className="whitespace-pre-line">{part}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

function ExportActions({
  busy,
  onPdf,
  onDocx,
  onCopy,
  copied,
  revision,
  estimate,
  pdfLabel,
  docxLabel,
}: {
  busy: Busy;
  onPdf: () => void;
  onDocx: () => void;
  onCopy: () => void;
  copied: boolean;
  revision: string;
  estimate: number;
  pdfLabel: string;
  docxLabel: string;
}) {
  const t = useTranslations("Tools");
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(`${revision}T12:00:00Z`));
  const isPdf = busy === "resume-pdf" || busy === "letter-pdf";
  const isDocx = busy === "resume-docx" || busy === "letter-docx";
  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-soft">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" className="h-9 gap-1.5" onClick={onPdf} disabled={busy !== null}>
          {isPdf ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <FileDown className="size-3.5" aria-hidden="true" />}
          {pdfLabel}
        </Button>
        <Button type="button" size="sm" variant="outline" className="h-9 gap-1.5" onClick={onDocx} disabled={busy !== null}>
          {isDocx ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <FileText className="size-3.5" aria-hidden="true" />}
          {docxLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-9 gap-1.5" onClick={onCopy}>
          {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {t("common.copyText")}
        </Button>
      </div>
      <p className="mt-2 text-micro font-bold text-ink-muted">
        {t("common.exportMeta", { size: estimate, date })}
      </p>
    </div>
  );
}

export function ResumeTool() {
  const t = useTranslations("Resume");
  const tt = useTranslations("Tools");
  const locale = useLocale();
  const initialLanguage: ResumeLanguage = locale === "en" || locale === "pl" ? locale : "uk";
  const [tab, setTab] = useState<"resume" | "letter">("resume");
  const [resume, setResume] = useState<ResumeData>(() => exampleResume(initialLanguage));
  const [letter, setLetter] = useState<CoverLetterData>(() => ({ ...defaultLetter(exampleResume(initialLanguage)), date: todayIso() }));
  const [hydrated, setHydrated] = useState(false);
  const [letterReady, setLetterReady] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [status, setStatus] = useState<SaveState>("idle");
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [undo, setUndo] = useState<{ message: string; restore: () => void } | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const hydratedRef = useRef(false);
  const { copied, copy } = useCopyFeedback();
  const closeUndo = useCallback(() => setUndo(null), []);

  const update = useCallback((change: (current: ResumeData) => ResumeData) => {
    setResume((current) => change(current));
    setStatus("saving");
  }, []);

  const updateLetter = useCallback((change: (current: CoverLetterData) => CoverLetterData) => {
    setLetter((current) => change(current));
    setStatus("saving");
  }, []);

  // Відновлення локальної чернетки після монтування.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "letter") setTab("letter");
      const record = getDraft("resume");
      if (record) {
        const restored = normalizeResume(record.data, initialLanguage);
        setResume(restored);
        setHasDraft(true);
        setStatus("saved");
      }
      const savedLetter = getDraft("letter");
      if (savedLetter) {
        const data = savedLetter.data as { letter?: CoverLetterData } | null;
        if (data?.letter) {
          setLetter({ ...data.letter, date: data.letter.date || todayIso() });
        } else {
          setLetter((current) => ({ ...current, date: current.date || todayIso() }));
        }
      } else {
        const base = record ? normalizeResume(record.data, initialLanguage) : exampleResume(initialLanguage);
        setLetter((current) => ({
          ...current,
          position: current.position || base.contact.headline.split("·")[0]?.trim() || "",
          body: current.body || buildCoverLetterBody(base, current, base.language),
        }));
      }
      setLetterReady(true);
      setHydrated(true);
      hydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialLanguage]);

  // Автозбереження резюме.
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      const saved = saveDraft({
        id: "resume",
        kind: "resume",
        title: t("draftTitle", { name: resume.contact.fullName.trim() || t("untitled") }),
        data: resume,
      });
      if (saved) {
        setHasDraft(true);
        setStatus("saved");
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [hydrated, resume, t]);

  // Автозбереження листа окремим записом для менеджера чернеток.
  useEffect(() => {
    if (!hydrated || !letterReady) return;
    const timer = window.setTimeout(() => {
      saveDraft({
        id: "letter",
        kind: "letter",
        title: t("letterDraftTitle", { name: resume.contact.fullName.trim() || t("untitled") }),
        data: { letter, resume },
      });
      setStatus("saved");
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, letterReady, letter]);

  const labels = RESUME_LABELS[resume.language];

  function changeResumeLanguage(next: ResumeLanguage) {
    const nextResume = { ...resume, language: next };
    const previousBody = buildCoverLetterBody(resume, letter, resume.language);
    setResume(nextResume);
    setStatus("saving");
    if (!letter.body.trim() || letter.body.trim() === previousBody.trim()) {
      setLetter((current) => ({ ...current, body: buildCoverLetterBody(nextResume, current, next) }));
    }
  }

  function deleteItem<K extends "experience" | "education" | "skills" | "languages" | "certificates" | "projects">(key: K, id: string) {
    const list = resume[key] as Array<{ id: string }>;
    const index = list.findIndex((item) => item.id === id);
    if (index < 0) return;
    const removed = list[index];
    update((current) => ({ ...current, [key]: (current[key] as Array<{ id: string }>).filter((item) => item.id !== id) }));
    setUndo({
      message: t("deleted"),
      restore: () => {
        setResume((current) => {
          const currentList = current[key] as Array<{ id: string }>;
          return { ...current, [key]: [...currentList.slice(0, index), removed, ...currentList.slice(index)] };
        });
        setStatus("saving");
      },
    });
  }

  function addExperience() {
    update((current) => ({
      ...current,
      experience: [...current.experience, { id: createId(), company: "", role: "", start: "", end: "", current: false, description: "", achievements: "" }],
    }));
  }

  function addEducation() {
    update((current) => ({
      ...current,
      education: [...current.education, { id: createId(), institution: "", degree: "", start: "", end: "" }],
    }));
  }

  function addSkill() {
    update((current) => ({ ...current, skills: [...current.skills, { id: createId(), name: "", level: "" }] }));
  }

  function addLanguage() {
    update((current) => ({ ...current, languages: [...current.languages, { id: createId(), name: "", level: "" }] }));
  }

  function addCertificate() {
    update((current) => ({ ...current, certificates: [...current.certificates, { id: createId(), name: "", issuer: "", year: "" }] }));
  }

  function addProject() {
    update((current) => ({ ...current, projects: [...current.projects, { id: createId(), name: "", role: "", description: "" }] }));
  }

  function reorderSections(from: number, to: number) {
    update((current) => ({ ...current, order: moveItem(current.order, from, to) }));
  }

  function toggleSection(key: ResumeSectionKey, value: boolean) {
    update((current) => ({ ...current, visible: { ...current.visible, [key]: value } }));
  }

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(t("photoError"));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError(t("photoTooLarge"));
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const max = 360;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("no canvas");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.84);
      update((current) => ({ ...current, photo: true, photoData: data }));
      setError(null);
    } catch {
      setError(t("photoError"));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function exportPdf(kind: "resume" | "letter") {
    setBusy(kind === "resume" ? "resume-pdf" : "letter-pdf");
    setError(null);
    try {
      const blob = kind === "resume" ? await generateResumePdf(resume) : await generateLetterPdf(resume, letter);
      const name = resume.contact.fullName.trim().replace(/\s+/g, "-") || "resume";
      downloadBlob(blob, kind === "resume" ? `${name}-CV.pdf` : `${name}-cover-letter.pdf`);
    } catch {
      setError(tt("common.exportError"));
    } finally {
      setBusy(null);
    }
  }

  async function exportDocx(kind: "resume" | "letter") {
    setBusy(kind === "resume" ? "resume-docx" : "letter-docx");
    setError(null);
    try {
      const blob = kind === "resume" ? await generateResumeDocx(resume) : await generateLetterDocx(resume, letter);
      const name = resume.contact.fullName.trim().replace(/\s+/g, "-") || "resume";
      downloadBlob(blob, kind === "resume" ? `${name}-CV.docx` : `${name}-cover-letter.docx`);
    } catch {
      setError(tt("common.exportError"));
    } finally {
      setBusy(null);
    }
  }

  function copyResume() {
    void copy(tab === "resume" ? resumePlainText(resume) : letter.body);
  }

  function resetAll() {
    const blank = emptyResume(resume.language);
    setResume(blank);
    setStatus("saving");
    removeDraft("resume");
    setConfirmReset(false);
    setHasDraft(false);
  }

  const statusText = status === "saving" ? t("saving") : status === "saved" ? t("saved") : t("localOnly");

  const preview = useMemo(() => {
    if (tab === "letter") {
      return (
        <div className="space-y-3">
          <ExportActions
            busy={busy}
            onPdf={() => void exportPdf("letter")}
            onDocx={() => void exportDocx("letter")}
            onCopy={copyResume}
            copied={copied}
            revision={LETTER_REVISION}
            estimate={38}
            pdfLabel={t("downloadPdf")}
            docxLabel={t("downloadDocx")}
          />
          <div className="mx-auto max-w-[440px]">
            <LetterPaper resume={resume} letter={letter} label={t("letterPreview")} />
          </div>
          {error && <p role="alert" className="text-caption font-bold text-destructive">{error}</p>}
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <ExportActions
          busy={busy}
          onPdf={() => void exportPdf("resume")}
          onDocx={() => void exportDocx("resume")}
          onCopy={copyResume}
          copied={copied}
          revision={RESUME_REVISION}
          estimate={45}
          pdfLabel={t("downloadPdf")}
          docxLabel={t("downloadDocx")}
        />
        <div className="mx-auto max-w-[460px]">
          <ResumePaper resume={resume} label={t("preview")} />
        </div>
        {error && <p role="alert" className="text-caption font-bold text-destructive">{error}</p>}
      </div>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, copied, error, letter, resume, tab]);

  const controls = tab === "letter" ? (
    <div className="space-y-5">
      <p className="rounded-md border border-[color:var(--tool-border)] bg-[color:var(--tool-soft)] px-3 py-2 text-caption leading-hint text-ink-soft">{labels.letterHint}</p>
      <ToolField label={labels.letterCompany} htmlFor="letter-company">
        <Input id="letter-company" value={letter.company} onChange={(event) => updateLetter((current) => ({ ...current, company: event.target.value }))} />
      </ToolField>
      <ToolField label={labels.letterPosition} htmlFor="letter-position">
        <Input id="letter-position" value={letter.position} onChange={(event) => updateLetter((current) => ({ ...current, position: event.target.value }))} />
      </ToolField>
      <ToolField label={labels.letterRecipient} htmlFor="letter-recipient">
        <Input id="letter-recipient" value={letter.recipient} onChange={(event) => updateLetter((current) => ({ ...current, recipient: event.target.value }))} />
      </ToolField>
      <ToolField label={labels.letterDate} htmlFor="letter-date">
        <Input id="letter-date" type="date" value={letter.date} onChange={(event) => updateLetter((current) => ({ ...current, date: event.target.value }))} />
      </ToolField>
      <ToolField label={labels.letterBody} htmlFor="letter-body">
        <Textarea
          id="letter-body"
          rows={12}
          value={letter.body}
          onChange={(event) => updateLetter((current) => ({ ...current, body: event.target.value }))}
          className="min-h-[220px] text-caption leading-normal"
        />
      </ToolField>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 w-full gap-1.5"
        onClick={() => updateLetter((current) => ({ ...current, body: buildCoverLetterBody(resume, current, resume.language) }))}
      >
        <Sparkles className="size-3.5" aria-hidden="true" />
        {labels.letterGenerate}
      </Button>
    </div>
  ) : (
    <div className="space-y-5">
      <div className="space-y-2">
        <SectionTitle>{t("design")}</SectionTitle>
        <ToolField label={t("template")} htmlFor="resume-template">
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={t("template")}>
            {(["classic", "modern", "compact"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={resume.template === value}
                onClick={() => update((current) => ({ ...current, template: value }))}
                className={cn("rounded-md border px-2 py-2 text-micro font-extrabold transition-colors", resume.template === value ? "border-[color:var(--tool-accent)] bg-[color:var(--tool-soft)] text-[color:var(--tool-accent)]" : "border-border bg-card text-ink-soft hover:border-[color:var(--tool-border)]")}
              >
                {t(`templates.${value}`)}
              </button>
            ))}
          </div>
        </ToolField>
        <ToolField label={t("accent")} htmlFor="resume-accent">
          <div className="flex items-center gap-2">
            <input
              id="resume-accent"
              type="color"
              value={resume.accent}
              onChange={(event) => update((current) => ({ ...current, accent: event.target.value }))}
              className="h-9 w-12 cursor-pointer rounded-md border border-input bg-card p-1"
              aria-label={t("accent")}
            />
            <div className="flex flex-wrap gap-1.5">
              {["#0f766e", "#1d4ed8", "#9a5b13", "#a21b3f", "#6d28d9", "#0b1b33"].map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={color}
                  aria-pressed={resume.accent === color}
                  onClick={() => update((current) => ({ ...current, accent: color }))}
                  className={cn("size-6 rounded-full border-2 transition-[border-color,box-shadow] hover:shadow-[0_0_0_2px_var(--secondary)]", resume.accent === color ? "border-ink" : "border-card")}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </ToolField>
        <ToolField label={t("font")} htmlFor="resume-font">
          <NativeSelect id="resume-font" value={resume.font} onChange={(value) => update((current) => ({ ...current, font: value as ResumeData["font"] }))}>
            <option value="serif">{t("fonts.serif")}</option>
            <option value="sans">{t("fonts.sans")}</option>
          </NativeSelect>
        </ToolField>
        <ToolRange id="resume-size" label={t("fontSize")} min={9} max={13} step={0.5} value={resume.fontSize} display={`${resume.fontSize} pt`} onChange={(value) => update((current) => ({ ...current, fontSize: value }))} />
        <ToolRange id="resume-line" label={t("lineHeight")} min={1} max={1.6} step={0.05} value={resume.lineHeight} display={resume.lineHeight.toFixed(2)} onChange={(value) => update((current) => ({ ...current, lineHeight: value }))} />
        <ToolField label={t("density")} htmlFor="resume-density">
          <NativeSelect id="resume-density" value={resume.density} onChange={(value) => update((current) => ({ ...current, density: value as ResumeData["density"] }))}>
            <option value="compact">{t("densities.compact")}</option>
            <option value="normal">{t("densities.normal")}</option>
            <option value="airy">{t("densities.airy")}</option>
          </NativeSelect>
        </ToolField>
        <ToolRange id="resume-margin" label={t("margins")} min={10} max={25} step={1} value={resume.margin} display={`${resume.margin} mm`} onChange={(value) => update((current) => ({ ...current, margin: value }))} />
      </div>

      <div className="space-y-2">
        <SectionTitle>{t("photo")}</SectionTitle>
        <ToolSwitch checked={resume.photo} onChange={(value) => update((current) => ({ ...current, photo: value }))} label={t("showPhoto")} />
        {resume.photo && (
          <div className="flex items-center gap-2">
            <input ref={photoInput} type="file" accept="image/*" className="sr-only" onChange={(event) => void handlePhoto(event)} />
            <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => photoInput.current?.click()}>
              <Upload className="size-3.5" aria-hidden="true" />
              {t("uploadPhoto")}
            </Button>
            {resume.photoData && (
              <Button type="button" variant="ghost" size="sm" className="h-8 gap-1.5 text-destructive" onClick={() => update((current) => ({ ...current, photoData: "" }))}>
                <Trash2 className="size-3.5" aria-hidden="true" />
                {t("removePhoto")}
              </Button>
            )}
          </div>
        )}
        {resume.photoData && <p className="text-micro text-ink-muted">{t("photoHint")}</p>}
      </div>

      <div className="space-y-2">
        <SectionTitle>{t("language")}</SectionTitle>
        <NativeSelect id="resume-language" value={resume.language} onChange={(value) => changeResumeLanguage(value as ResumeLanguage)}>
          <option value="uk">{t("languages.uk")}</option>
          <option value="en">{t("languages.en")}</option>
          <option value="pl">{t("languages.pl")}</option>
        </NativeSelect>
        <p className="text-micro leading-hint text-ink-muted">{t("languageHint")}</p>
      </div>

      <div className="space-y-2">
        <SectionTitle>{t("sections")}</SectionTitle>
        <p className="text-micro leading-hint text-ink-muted">{t("orderHint")}</p>
        <div className="space-y-1.5" role="list" aria-label={t("sections")}>
          {resume.order.map((key, index) => (
            <div
              key={key}
              role="listitem"
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", String(index));
                event.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                event.preventDefault();
                const from = Number(event.dataTransfer.getData("text/plain"));
                if (Number.isInteger(from)) reorderSections(from, index);
              }}
              onKeyDown={(event) => {
                if (!event.altKey) return;
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  reorderSections(index, Math.max(0, index - 1));
                }
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  reorderSections(index, Math.min(resume.order.length - 1, index + 1));
                }
              }}
              tabIndex={0}
              className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1.5 focus-visible:border-ring"
            >
              <GripVertical className="size-3.5 shrink-0 cursor-grab text-ink-muted" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-caption font-bold">{t(`sectionNames.${key}`)}</span>
              <MiniSwitch checked={resume.visible[key]} onChange={(value) => toggleSection(key, value)} label={t(`sectionNames.${key}`)} />
              <button type="button" aria-label={t("moveUp", { name: t(`sectionNames.${key}`) })} disabled={index === 0} onClick={() => reorderSections(index, index - 1)} className="grid size-6 place-items-center rounded text-ink-muted hover:bg-secondary disabled:opacity-30">
                <ArrowUp className="size-3" aria-hidden="true" />
              </button>
              <button type="button" aria-label={t("moveDown", { name: t(`sectionNames.${key}`) })} disabled={index === resume.order.length - 1} onClick={() => reorderSections(index, index + 1)} className="grid size-6 place-items-center rounded text-ink-muted hover:bg-secondary disabled:opacity-30">
                <ArrowDown className="size-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <SectionTitle>{t("contact")}</SectionTitle>
        <ToolField label={t("fields.fullName")} htmlFor="resume-name"><Input id="resume-name" value={resume.contact.fullName} onChange={(event) => update((current) => ({ ...current, contact: { ...current.contact, fullName: event.target.value } }))} /></ToolField>
        <ToolField label={t("fields.headline")} htmlFor="resume-headline"><Input id="resume-headline" value={resume.contact.headline} onChange={(event) => update((current) => ({ ...current, contact: { ...current.contact, headline: event.target.value } }))} /></ToolField>
        <div className="grid grid-cols-2 gap-2">
          <ToolField label={t("fields.city")} htmlFor="resume-city"><Input id="resume-city" value={resume.contact.city} onChange={(event) => update((current) => ({ ...current, contact: { ...current.contact, city: event.target.value } }))} /></ToolField>
          <ToolField label={t("fields.phone")} htmlFor="resume-phone"><Input id="resume-phone" value={resume.contact.phone} onChange={(event) => update((current) => ({ ...current, contact: { ...current.contact, phone: event.target.value } }))} /></ToolField>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <ToolField label={t("fields.email")} htmlFor="resume-email"><Input id="resume-email" type="email" value={resume.contact.email} onChange={(event) => update((current) => ({ ...current, contact: { ...current.contact, email: event.target.value } }))} /></ToolField>
          <ToolField label={t("fields.website")} htmlFor="resume-website"><Input id="resume-website" value={resume.contact.website} onChange={(event) => update((current) => ({ ...current, contact: { ...current.contact, website: event.target.value } }))} /></ToolField>
        </div>
      </div>

      <div className="space-y-2">
        <SectionTitle>{t("profile")}</SectionTitle>
        <Textarea rows={5} value={resume.profile} onChange={(event) => update((current) => ({ ...current, profile: event.target.value }))} aria-label={t("profile")} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>{t("experience")}</SectionTitle>
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-micro" onClick={addExperience}><Plus className="size-3" aria-hidden="true" />{t("add")}</Button>
        </div>
        {resume.experience.map((item, index) => (
          <div key={item.id} className="space-y-2 rounded-md border border-border bg-surface/40 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-micro font-extrabold text-ink-muted">{t("itemNumber", { number: index + 1 })}</span>
              <button type="button" onClick={() => deleteItem("experience", item.id)} aria-label={t("delete")} className="grid size-6 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button>
            </div>
            <Input aria-label={t("fields.role")} placeholder={t("fields.role")} value={item.role} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, role: event.target.value }) }))} />
            <Input aria-label={t("fields.company")} placeholder={t("fields.company")} value={item.company} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, company: event.target.value }) }))} />
            <div className="grid grid-cols-2 gap-2">
              <Input aria-label={t("fields.start")} placeholder={t("fields.start")} value={item.start} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, start: event.target.value }) }))} />
              <Input aria-label={t("fields.end")} placeholder={t("fields.end")} value={item.end} disabled={item.current} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, end: event.target.value }) }))} />
            </div>
            <label className="flex items-center gap-2 text-micro font-bold text-ink-soft">
              <input type="checkbox" checked={item.current} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, current: event.target.checked }) }))} />
              {t("currentJob")}
            </label>
            <Textarea rows={2} aria-label={t("fields.description")} placeholder={t("fields.description")} value={item.description} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, description: event.target.value }) }))} />
            <Textarea rows={3} aria-label={t("fields.achievements")} placeholder={t("fields.achievementsPlaceholder")} value={item.achievements} onChange={(event) => update((current) => ({ ...current, experience: updateAt(current.experience, index, { ...item, achievements: event.target.value }) }))} />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>{t("education")}</SectionTitle>
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-micro" onClick={addEducation}><Plus className="size-3" aria-hidden="true" />{t("add")}</Button>
        </div>
        {resume.education.map((item, index) => (
          <div key={item.id} className="space-y-2 rounded-md border border-border bg-surface/40 p-2.5">
            <div className="flex items-center justify-between gap-2"><span className="text-micro font-extrabold text-ink-muted">{t("itemNumber", { number: index + 1 })}</span><button type="button" onClick={() => deleteItem("education", item.id)} aria-label={t("delete")} className="grid size-6 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button></div>
            <Input aria-label={t("fields.institution")} placeholder={t("fields.institution")} value={item.institution} onChange={(event) => update((current) => ({ ...current, education: updateAt(current.education, index, { ...item, institution: event.target.value }) }))} />
            <Input aria-label={t("fields.degree")} placeholder={t("fields.degree")} value={item.degree} onChange={(event) => update((current) => ({ ...current, education: updateAt(current.education, index, { ...item, degree: event.target.value }) }))} />
            <div className="grid grid-cols-2 gap-2">
              <Input aria-label={t("fields.start")} placeholder={t("fields.start")} value={item.start} onChange={(event) => update((current) => ({ ...current, education: updateAt(current.education, index, { ...item, start: event.target.value }) }))} />
              <Input aria-label={t("fields.end")} placeholder={t("fields.end")} value={item.end} onChange={(event) => update((current) => ({ ...current, education: updateAt(current.education, index, { ...item, end: event.target.value }) }))} />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2"><SectionTitle>{t("skills")}</SectionTitle><Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-micro" onClick={addSkill}><Plus className="size-3" aria-hidden="true" />{t("add")}</Button></div>
        {resume.skills.map((item, index) => (
          <div key={item.id} className="flex items-center gap-1.5">
            <Input aria-label={t("fields.skill")} value={item.name} placeholder={t("fields.skill")} onChange={(event) => update((current) => ({ ...current, skills: updateAt(current.skills, index, { ...item, name: event.target.value }) }))} />
            <Input aria-label={t("fields.level")} value={item.level} placeholder={t("fields.level")} className="w-28" onChange={(event) => update((current) => ({ ...current, skills: updateAt(current.skills, index, { ...item, level: event.target.value }) }))} />
            <button type="button" onClick={() => deleteItem("skills", item.id)} aria-label={t("delete")} className="grid size-7 shrink-0 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2"><SectionTitle>{t("languagesTitle")}</SectionTitle><Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-micro" onClick={addLanguage}><Plus className="size-3" aria-hidden="true" />{t("add")}</Button></div>
        {resume.languages.map((item, index) => (
          <div key={item.id} className="flex items-center gap-1.5">
            <Input aria-label={t("fields.language")} value={item.name} placeholder={t("fields.language")} onChange={(event) => update((current) => ({ ...current, languages: updateAt(current.languages, index, { ...item, name: event.target.value }) }))} />
            <Input aria-label={t("fields.level")} value={item.level} placeholder={t("fields.level")} className="w-32" onChange={(event) => update((current) => ({ ...current, languages: updateAt(current.languages, index, { ...item, level: event.target.value }) }))} />
            <button type="button" onClick={() => deleteItem("languages", item.id)} aria-label={t("delete")} className="grid size-7 shrink-0 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2"><SectionTitle>{t("certificates")}</SectionTitle><Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-micro" onClick={addCertificate}><Plus className="size-3" aria-hidden="true" />{t("add")}</Button></div>
        {resume.certificates.map((item, index) => (
          <div key={item.id} className="space-y-1.5 rounded-md border border-border bg-surface/40 p-2">
            <div className="flex gap-1.5"><Input aria-label={t("fields.certificate")} value={item.name} placeholder={t("fields.certificate")} onChange={(event) => update((current) => ({ ...current, certificates: updateAt(current.certificates, index, { ...item, name: event.target.value }) }))} /><button type="button" onClick={() => deleteItem("certificates", item.id)} aria-label={t("delete")} className="grid size-7 shrink-0 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button></div>
            <div className="grid grid-cols-[1fr_70px] gap-1.5"><Input aria-label={t("fields.issuer")} value={item.issuer} placeholder={t("fields.issuer")} onChange={(event) => update((current) => ({ ...current, certificates: updateAt(current.certificates, index, { ...item, issuer: event.target.value }) }))} /><Input aria-label={t("fields.year")} value={item.year} placeholder={t("fields.year")} onChange={(event) => update((current) => ({ ...current, certificates: updateAt(current.certificates, index, { ...item, year: event.target.value }) }))} /></div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2"><SectionTitle>{t("projects")}</SectionTitle><Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-micro" onClick={addProject}><Plus className="size-3" aria-hidden="true" />{t("add")}</Button></div>
        {resume.projects.map((item, index) => (
          <div key={item.id} className="space-y-1.5 rounded-md border border-border bg-surface/40 p-2">
            <div className="flex gap-1.5"><Input aria-label={t("fields.project")} value={item.name} placeholder={t("fields.project")} onChange={(event) => update((current) => ({ ...current, projects: updateAt(current.projects, index, { ...item, name: event.target.value }) }))} /><button type="button" onClick={() => deleteItem("projects", item.id)} aria-label={t("delete")} className="grid size-7 shrink-0 place-items-center rounded text-destructive hover:bg-destructive/10"><Trash2 className="size-3.5" aria-hidden="true" /></button></div>
            <Input aria-label={t("fields.role")} value={item.role} placeholder={t("fields.role")} onChange={(event) => update((current) => ({ ...current, projects: updateAt(current.projects, index, { ...item, role: event.target.value }) }))} />
            <Textarea rows={2} aria-label={t("fields.description")} value={item.description} placeholder={t("fields.description")} onChange={(event) => update((current) => ({ ...current, projects: updateAt(current.projects, index, { ...item, description: event.target.value }) }))} />
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        {confirmReset ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
            <p className="text-caption font-bold text-destructive">{t("resetConfirm")}</p>
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" variant="destructive" className="h-8" onClick={resetAll}>{t("resetYes")}</Button>
              <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => setConfirmReset(false)}>{t("cancel")}</Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="sm" variant="outline" className="h-9 w-full gap-1.5" onClick={() => setConfirmReset(true)}><RotateCcw className="size-3.5" aria-hidden="true" />{t("reset")}</Button>
        )}
        <Button type="button" size="sm" variant="outline" className="h-9 w-full gap-1.5" onClick={() => { const example = exampleResume(resume.language); setResume(example); setStatus("saving"); }}>
          <Sparkles className="size-3.5" aria-hidden="true" />
          {t("fillExample")}
        </Button>
      </div>
    </div>
  );

  const tabs = (
    <div className="inline-flex rounded-lg border border-border bg-card p-1" role="tablist" aria-label={t("modes")}>
      <button type="button" role="tab" aria-selected={tab === "resume"} onClick={() => setTab("resume")} className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-caption font-extrabold transition-colors", tab === "resume" ? "bg-ink text-card" : "text-ink-soft hover:bg-secondary")}>
        <UserRound className="size-3.5" aria-hidden="true" />
        {t("resumeTab")}
      </button>
      <button type="button" role="tab" aria-selected={tab === "letter"} onClick={() => {
        setTab("letter");
        if (!letter.body) setLetter((current) => ({ ...current, body: buildCoverLetterBody(resume, current, resume.language) }));
      }} className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-caption font-extrabold transition-colors", tab === "letter" ? "bg-ink text-card" : "text-ink-soft hover:bg-secondary")}>
        <Mail className="size-3.5" aria-hidden="true" />
        {t("letterTab")}
      </button>
    </div>
  );

  const statusBadge = (
    <p className={cn("flex items-center gap-1.5 text-micro font-bold", status === "saved" ? "text-[color:var(--success)]" : "text-ink-muted")} aria-live="polite">
      {status === "saving" ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
      {statusText}
      {hasDraft && <span className="hidden text-ink-muted sm:inline">· {t("localOnly")}</span>}
    </p>
  );

  return (
    <>
      <BuilderShell
        tool={RESUME_TOOL}
        tabs={<div className="flex flex-wrap items-center justify-between gap-2">{tabs}{statusBadge}</div>}
        controls={controls}
        result={preview}
      />
      {undo && (
        <UndoToast
          message={undo.message}
          actionLabel={t("undo")}
          onAction={() => { undo.restore(); setUndo(null); }}
          onClose={closeUndo}
        />
      )}
    </>
  );
}

