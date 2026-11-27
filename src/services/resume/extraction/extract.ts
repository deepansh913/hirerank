// Resume text extraction service.
// Kept behind a single entry point so the underlying libraries can be swapped
// without touching callers. Extraction is fault-tolerant: a malformed file
// throws a typed error instead of crashing the app.

import mammoth from "mammoth";

export class ExtractionError extends Error {}

export type ExtractableType = "pdf" | "docx";

async function extractPdf(buffer: Buffer): Promise<string> {
  // pdfjs-dist legacy build runs in Node without a worker.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const doc = await pdfjs.getDocument({
    data,
    isEvalSupported: false,
    disableFontFace: true,
    useWorkerFetch: false,
    verbosity: 0,
  }).promise;
  try {
    const pages: string[] = [];
    const maxPages = Math.min(doc.numPages, 30); // hard cap for safety
    for (let i = 1; i <= maxPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const text = item.str;
        // Insert a line break when the vertical position changes (new line).
        const y = "transform" in item ? (item.transform?.[5] ?? null) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) lines.push("");
        lines.push(text);
        if (y !== null) lastY = y;
      }
      pages.push(lines.join(" ").replace(/[ \t]+/g, " ").trim());
    }
    return pages.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  } finally {
    await doc.destroy();
  }
}

async function extractDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value.replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Extract plain text from a resume buffer. Throws ExtractionError on failure.
 */
export async function extractText(fileType: ExtractableType, buffer: Buffer): Promise<string> {
  try {
    const text = fileType === "pdf" ? await extractPdf(buffer) : await extractDocx(buffer);
    if (!text || text.length < 20) {
      throw new ExtractionError(
        "Could not extract readable text from this file. It may be a scanned image or corrupted.",
      );
    }
    return text;
  } catch (err) {
    if (err instanceof ExtractionError) throw err;
    throw new ExtractionError(
      `Failed to read the ${fileType.toUpperCase()} file: ${err instanceof Error ? err.message : "unknown error"}`,
    );
  }
}
