"use client";

export type PdfFontFamily = "serif" | "sans";

const FAMILIES = {
  serif: {
    name: "PTSerif",
    files: {
      normal: "PT_Serif-Web-Regular.ttf",
      bold: "PT_Serif-Web-Bold.ttf",
      italics: "PT_Serif-Web-Italic.ttf",
      bolditalics: "PT_Serif-Web-Bold.ttf",
    },
  },
  sans: {
    name: "PTSans",
    files: {
      normal: "PT_Sans-Web-Regular.ttf",
      bold: "PT_Sans-Web-Bold.ttf",
      italics: "PT_Sans-Web-Regular.ttf",
      bolditalics: "PT_Sans-Web-Bold.ttf",
    },
  },
} as const;

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

const loaded = new Map<PdfFontFamily, Promise<string>>();

/** Вантажить TTF і реєструє родину в pdfmake лише під час експорту. */
export async function ensurePdfFont(family: PdfFontFamily): Promise<string> {
  const cached = loaded.get(family);
  if (cached) return cached;

  const promise = (async () => {
    const config = FAMILIES[family];
    const uniqueFiles = [...new Set(Object.values(config.files))];
    const entries = await Promise.all(
      uniqueFiles.map(async (file) => {
        const response = await fetch(`/fonts/${file}`, { cache: "force-cache" });
        if (!response.ok) throw new Error(`Font ${file} could not be loaded`);
        return [file, toBase64(await response.arrayBuffer())] as const;
      }),
    );
    const pdfMake = (await import("pdfmake/build/pdfmake")).default;
    pdfMake.addVirtualFileSystem(Object.fromEntries(entries));
    pdfMake.addFonts({ [config.name]: config.files });
    return config.name;
  })().catch((error) => {
    loaded.delete(family);
    throw error;
  });

  loaded.set(family, promise);
  return promise;
}

export async function getPdfMake() {
  return (await import("pdfmake/build/pdfmake")).default;
}
