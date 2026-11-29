"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, RotateCcw, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/tools/tool-shell";
import { ToolColor, ToolCopyButton, ToolError, ToolField, ToolRange, ToolSelect, ToolSwitch } from "@/components/tools/tool-ui";
import { downloadBlob } from "@/lib/download";
import { getTool } from "@/lib/tools";

type Format = "png" | "svg";
type Ecc = "L" | "M" | "Q" | "H";

const DEFAULTS = {
  text: "https://example.com",
  size: 320,
  margin: 4,
  ecc: "M" as Ecc,
  fg: "#0b1b33",
  bg: "#fffdf8",
  format: "png" as Format,
  quiet: true,
};

export function QrCodeTool() {
  const t = useTranslations("Tools");
  const tool = getTool("qr-code")!;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [text, setText] = useState(DEFAULTS.text);
  const [size, setSize] = useState(DEFAULTS.size);
  const [margin, setMargin] = useState(DEFAULTS.margin);
  const [ecc, setEcc] = useState<Ecc>(DEFAULTS.ecc);
  const [fg, setFg] = useState(DEFAULTS.fg);
  const [bg, setBg] = useState(DEFAULTS.bg);
  const [format, setFormat] = useState<Format>(DEFAULTS.format);
  const [quiet, setQuiet] = useState(DEFAULTS.quiet);
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const value = text.trim();

  useEffect(() => {
    let active = true;
    async function render() {
      if (!value || !canvasRef.current) {
        setSvg("");
        setError(false);
        return;
      }
      try {
        const QRCode = (await import("qrcode")).default;
        const options = {
          width: size,
          // Тиха зона кодується в сам PNG/SVG, а не лише в прев’ю.
          margin: quiet ? margin : 0,
          errorCorrectionLevel: ecc,
          color: { dark: fg, light: bg },
        };
        await QRCode.toCanvas(canvasRef.current, value, options);
        const markup = await QRCode.toString(value, { ...options, type: "svg" });
        if (active) {
          setSvg(markup);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      }
    }
    void render();
    return () => { active = false; };
  }, [value, size, margin, ecc, fg, bg, quiet]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function showCopied() {
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  }

  async function copyQr() {
    if (!value) return;
    try {
      if (format === "svg" && svg) {
        await navigator.clipboard.writeText(svg);
      } else if (canvasRef.current) {
        const blob = await new Promise<Blob | null>((resolve) => canvasRef.current?.toBlob(resolve, "image/png"));
        if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        } else {
          await navigator.clipboard.writeText(value);
        }
      }
      showCopied();
    } catch {
      try {
        await navigator.clipboard.writeText(value);
        showCopied();
      } catch {
        // Браузер може заборонити доступ до буфера обміну.
      }
    }
  }

  function download() {
    if (!value) return;
    if (format === "svg" && svg) {
      downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), "qr-code.svg");
      return;
    }
    canvasRef.current?.toBlob((blob) => {
      if (blob) downloadBlob(blob, "qr-code.png");
    }, "image/png");
  }

  function reset() {
    setText(DEFAULTS.text);
    setSize(DEFAULTS.size);
    setMargin(DEFAULTS.margin);
    setEcc(DEFAULTS.ecc);
    setFg(DEFAULTS.fg);
    setBg(DEFAULTS.bg);
    setFormat(DEFAULTS.format);
    setQuiet(DEFAULTS.quiet);
  }

  return (
    <ToolShell
      tool={tool}
      controls={
        <>
          <ToolField label={t("items.qr-code.content")} htmlFor="qr-text">
            <textarea
              id="qr-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={3}
              maxLength={1200}
              placeholder={t("items.qr-code.placeholder")}
              className="w-full resize-y rounded-md border border-[color:var(--input)] bg-card px-3 py-2 text-caption leading-normal text-ink focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
          </ToolField>
          <ToolRange id="qr-size" label={t("items.qr-code.size")} value={size} min={160} max={640} step={20} onChange={setSize} display={`${size} px`} />
          <ToolRange id="qr-margin" label={t("items.qr-code.margin")} value={margin} min={4} max={16} step={1} onChange={setMargin} display={quiet ? `${margin} ${t("items.qr-code.modules")}` : "0"} disabled={!quiet} />
          <ToolField label={t("items.qr-code.ecc")} htmlFor="qr-ecc">
            <ToolSelect id="qr-ecc" value={ecc} onChange={(next) => setEcc(next as Ecc)} options={[
              { value: "L", label: t("items.qr-code.eccL") },
              { value: "M", label: t("items.qr-code.eccM") },
              { value: "Q", label: t("items.qr-code.eccQ") },
              { value: "H", label: t("items.qr-code.eccH") },
            ]} label={t("items.qr-code.ecc")} />
          </ToolField>
          <div className="space-y-2.5 rounded-md border border-border bg-secondary/25 p-3">
            <ToolColor id="qr-fg" label={t("items.qr-code.foreground")} value={fg} onChange={setFg} />
            <ToolColor id="qr-bg" label={t("items.qr-code.background")} value={bg} onChange={setBg} />
          </div>
          <ToolField label={t("items.qr-code.format")} htmlFor="qr-format">
            <ToolSelect id="qr-format" value={format} onChange={(next) => setFormat(next as Format)} options={[{ value: "png", label: t("items.qr-code.png") }, { value: "svg", label: t("items.qr-code.svg") }]} label={t("items.qr-code.format")} />
          </ToolField>
          <ToolSwitch checked={quiet} onChange={setQuiet} label={t("items.qr-code.quiet")} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" className="h-9 flex-1 gap-1.5" onClick={download} disabled={!value}>
              <Download className="size-3.5" aria-hidden="true" /> {t("common.download")}
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-9 flex-1 gap-1.5" onClick={() => void copyQr()} disabled={!value}>
              {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />} {copied ? t("common.copied") : t("common.copy")}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-9 gap-1.5" onClick={reset}>
              <RotateCcw className="size-3.5" aria-hidden="true" /> {t("common.reset")}
            </Button>
          </div>
        </>
      }
      result={
        <div className="paper-panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-micro font-extrabold uppercase tracking-[0.16em] text-ink-muted">{t("common.result")}</p>
            {value ? <ToolCopyButton value={value} label={t("common.copyText")} /> : null}
          </div>
          {!value ? <div className="mt-4"><ToolError>{t("items.qr-code.empty")}</ToolError></div> : null}
          {error ? <div className="mt-4"><ToolError>{t("items.qr-code.error")}</ToolError></div> : null}
          <div
            className="mx-auto mt-4 flex w-fit max-w-full items-center justify-center overflow-auto rounded-md border border-border"
            style={{ backgroundColor: bg, padding: 8 }}
          >
            <canvas ref={canvasRef} className={format === "png" ? "block h-auto max-w-full" : "hidden"} style={{ width: size, maxWidth: "100%" }} aria-label={t("items.qr-code.preview")} />
            {format === "svg" && svg ? <div className="max-w-full [&>svg]:h-auto [&>svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
          </div>
          <p className="mt-3 text-center text-micro leading-hint text-ink-muted">{t("items.qr-code.hint")}</p>
        </div>
      }
    />
  );
}
