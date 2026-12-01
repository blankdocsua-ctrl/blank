import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";
export const OG_FREE: Record<string, string> = {
  uk: "Безкоштовно",
  en: "Free",
  pl: "Bezpłatnie",
};

type OgFont = {
  name: string;
  data: Buffer;
  weight: 400 | 700;
  style: "normal";
};

let fontsPromise: Promise<OgFont[]> | null = null;

/**
 * PT Serif лежить у репозиторії, тому картинка збирається без мережі.
 * Один раз читаємо файли на процес — далі віддаємо з кешу.
 */
export async function ogFonts(): Promise<OgFont[]> {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      readFile(join(process.cwd(), "public/fonts/PT_Serif-Web-Regular.ttf")),
      readFile(join(process.cwd(), "public/fonts/PT_Serif-Web-Bold.ttf")),
    ]).then(([regular, bold]) => [
      { name: "PT Serif", data: regular, weight: 400 as const, style: "normal" as const },
      { name: "PT Serif", data: bold, weight: 700 as const, style: "normal" as const },
    ]);
  }
  return fontsPromise;
}

export function ogCard({
  title,
  kicker,
  accent,
  site,
  badge,
  footer,
}: {
  title: string;
  kicker: string;
  accent: string;
  site: string;
  badge?: string;
  footer?: string;
}) {
  const fontSize = title.length <= 40 ? 66 : title.length <= 64 ? 56 : title.length <= 82 ? 48 : 42;
  const host = site.replace(/^https?:\/\//, "").replace(/\/+$/, "");

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#0c1420",
        color: "#fbf7ee",
        padding: "64px 72px 56px",
        position: "relative",
        fontFamily: "PT Serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 18,
          background: accent,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -160,
          top: -190,
          width: 560,
          height: 560,
          borderRadius: 280,
          background: accent,
          opacity: 0.16,
          display: "flex",
        }}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 62,
              height: 62,
              borderRadius: 12,
              background: "#fbf7ee",
              color: "#0c1420",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 42,
              fontWeight: 700,
              paddingBottom: 6,
            }}
          >
            Б
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1 }}>Бланк</div>
            <div style={{ fontSize: 20, lineHeight: 1.3, color: "#a9b6c7" }}>документи онлайн</div>
          </div>
        </div>
        {badge ? (
          <div
            style={{
              display: "flex",
              border: `2px solid ${accent}`,
              color: accent,
              borderRadius: 999,
              padding: "9px 22px",
              fontSize: 23,
              fontWeight: 700,
            }}
          >
            {badge}
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", marginTop: 76, flex: 1 }}>
        <div
          style={{
            display: "flex",
            color: accent,
            fontSize: 25,
            fontWeight: 700,
            letterSpacing: 1.5,
            textTransform: "uppercase",
            marginBottom: 20,
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            display: "flex",
            fontSize,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: -1.2,
            maxWidth: 980,
          }}
        >
          {title}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: "1px solid rgba(251,247,238,0.22)",
          paddingTop: 24,
          color: "#b9c3d0",
          fontSize: 23,
        }}
      >
        <div style={{ display: "flex" }}>{host}</div>
        <div style={{ display: "flex", color: accent, fontWeight: 700 }}>{footer ?? "Безкоштовно"}</div>
      </div>
    </div>
  );
}

export function renderOgCard(options: {
  title: string;
  kicker: string;
  accent: string;
  site: string;
  badge?: string;
  footer?: string;
}) {
  return ogFonts().then(
    (fonts) =>
      new ImageResponse(ogCard(options), {
        ...OG_SIZE,
        fonts,
      }),
  );
}
