declare module "pdfmake/build/pdfmake" {
  type Fonts = Record<
    string,
    { normal: string; bold?: string; italics?: string; bolditalics?: string }
  >;

  interface PdfDocument {
    getBlob(): Promise<Blob>;
  }

  interface PdfMake {
    addFonts(fonts: Fonts): void;
    addVirtualFileSystem(files: Record<string, string | { data: string; encoding?: string }>): void;
    createPdf(definition: Record<string, unknown>): PdfDocument;
  }

  const pdfMake: PdfMake;
  export default pdfMake;
}
