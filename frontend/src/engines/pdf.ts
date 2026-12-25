export interface PdfInfo {
  pageCount: number;
  title?: string;
}

export async function inspectPdf(file: File): Promise<PdfInfo> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    pageCount: doc.getPageCount(),
    title: doc.getTitle() || undefined,
  };
}

export async function mergePdfFiles(
  files: File[],
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const merged = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const bytes = await files[i].arrayBuffer();
    const src = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    onProgress?.(Math.round(((i + 1) / files.length) * 90));
  }

  const outBytes = await merged.save({ useObjectStreams: true });
  onProgress?.(100);
  return new Blob([outBytes.slice()], { type: "application/pdf" });
}

export function parsePageRangeExpression(expr: string, totalPages: number): number[] {
  const parts = expr
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const result: number[] = [];

  for (const part of parts) {
    if (part.includes("-")) {
      const [startStr, endStr] = part.split("-").map((s) => s.trim());
      const start = Math.max(1, Math.min(totalPages, Number.parseInt(startStr, 10)));
      const end = Math.max(1, Math.min(totalPages, Number.parseInt(endStr, 10)));
      if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
      if (start <= end) {
        for (let p = start; p <= end; p++) result.push(p - 1);
      } else {
        for (let p = start; p >= end; p--) result.push(p - 1);
      }
    } else {
      const num = Number.parseInt(part, 10);
      if (Number.isFinite(num) && num >= 1 && num <= totalPages) {
        result.push(num - 1);
      }
    }
  }
  return result;
}

export async function extractPdfPages(
  file: File,
  zeroBasedIndices: number[],
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  onProgress?.(20);
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const dest = await PDFDocument.create();
  onProgress?.(55);
  const copied = await dest.copyPages(src, zeroBasedIndices);
  copied.forEach((p) => dest.addPage(p));
  const out = await dest.save({ useObjectStreams: true });
  onProgress?.(100);
  return new Blob([out.slice()], { type: "application/pdf" });
}

export interface SplitOutputItem {
  filename: string;
  blob: Blob;
  pageLabel: string;
}

export async function splitPdfToFiles(
  file: File,
  mode: "each-page" | "ranges",
  rangeGroups: string[],
  onProgress?: (pct: number) => void
): Promise<{ items: SplitOutputItem[]; zipBlob: Blob }> {
  const [{ PDFDocument }, { default: JSZip }] = await Promise.all([
    import("pdf-lib"),
    import("jszip"),
  ]);

  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes);
  const total = src.getPageCount();
  const baseName = file.name.replace(/\.pdf$/i, "") || "document";

  const groups: Array<{ label: string; indices: number[] }> = [];
  if (mode === "each-page") {
    for (let i = 0; i < total; i++) {
      groups.push({ label: `page-${i + 1}`, indices: [i] });
    }
  } else {
    rangeGroups.forEach((expr, idx) => {
      const indices = parsePageRangeExpression(expr, total);
      if (indices.length > 0) {
        groups.push({ label: `part-${idx + 1}-pages-${expr.replace(/\s+/g, "")}`, indices });
      }
    });
  }

  const zip = new JSZip();
  const items: SplitOutputItem[] = [];

  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const dest = await PDFDocument.create();
    const copied = await dest.copyPages(src, g.indices);
    copied.forEach((p) => dest.addPage(p));
    const out = await dest.save({ useObjectStreams: true });
    const blob = new Blob([out.slice()], { type: "application/pdf" });
    const filename = `${baseName}-${g.label}.pdf`;
    zip.file(filename, out);
    items.push({ filename, blob, pageLabel: `${g.indices.length} page${g.indices.length > 1 ? "s" : ""}` });
    onProgress?.(Math.round(((i + 1) / groups.length) * 85));
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  onProgress?.(100);
  return { items, zipBlob };
}

export async function rotatePdfPages(
  file: File,
  angle: 90 | 180 | 270,
  pageIndices: number[] | "all",
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const { PDFDocument, degrees } = await import("pdf-lib");
  onProgress?.(25);
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  const targets =
    pageIndices === "all"
      ? pages.map((_, idx) => idx)
      : pageIndices.filter((i) => i >= 0 && i < pages.length);

  for (const idx of targets) {
    const page = pages[idx];
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  }
  onProgress?.(75);
  const out = await doc.save({ useObjectStreams: true });
  onProgress?.(100);
  return new Blob([out.slice()], { type: "application/pdf" });
}

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  return pdfjs;
}

export interface RenderedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  blob: Blob;
  previewUrl: string;
  filename: string;
}

export async function renderPdfToImages(
  file: File,
  format: "image/png" | "image/jpeg" | "image/webp",
  scale: number,
  quality: number,
  onProgress?: (pct: number) => void
): Promise<{ pages: RenderedPdfPage[]; zipBlob: Blob }> {
  const [pdfjs, { default: JSZip }] = await Promise.all([loadPdfJs(), import("jszip")]);
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const total = pdf.numPages;
  const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
  const baseName = file.name.replace(/\.pdf$/i, "") || "page";

  const pages: RenderedPdfPage[] = [];
  const zip = new JSZip();

  for (let p = 1; p <= total; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Failed to encode page image"))),
        format,
        quality
      );
    });

    const filename = `${baseName}-page-${p}.${ext}`;
    const previewUrl = URL.createObjectURL(blob);
    zip.file(filename, blob);
    pages.push({
      pageNumber: p,
      width: canvas.width,
      height: canvas.height,
      blob,
      previewUrl,
      filename,
    });
    onProgress?.(Math.round((p / total) * 90));
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  onProgress?.(100);
  return { pages, zipBlob };
}

export async function compressPdfFile(
  file: File,
  mode: "structural" | "balanced" | "strong",
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();

  if (mode === "structural") {
    onProgress?.(30);
    const src = await PDFDocument.load(bytes);
    const clean = await PDFDocument.create();
    const copied = await clean.copyPages(src, src.getPageIndices());
    copied.forEach((p) => clean.addPage(p));
    clean.setTitle("");
    clean.setAuthor("");
    clean.setSubject("");
    clean.setKeywords([]);
    clean.setProducer("bop.");
    clean.setCreator("bop.");
    onProgress?.(80);
    const out = await clean.save({ useObjectStreams: true, addDefaultPage: false });
    onProgress?.(100);
    return new Blob([out.slice()], { type: "application/pdf" });
  }
  const pdfjs = await loadPdfJs();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
  const outDoc = await PDFDocument.create();
  const scale = mode === "balanced" ? 1.35 : 1.0;
  const jpegQuality = mode === "balanced" ? 0.72 : 0.52;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const origViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(renderViewport.width);
    canvas.height = Math.round(renderViewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("JPEG compression failed"))),
        "image/jpeg",
        jpegQuality
      );
    });
    const jpegBytes = await jpegBlob.arrayBuffer();
    const embedded = await outDoc.embedJpg(jpegBytes);
    const newPage = outDoc.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });
    onProgress?.(Math.round((p / pdf.numPages) * 90));
  }

  const outBytes = await outDoc.save({ useObjectStreams: true });
  onProgress?.(100);
  return new Blob([outBytes.slice()], { type: "application/pdf" });
}