import { describe, it, expect } from "vitest";
import { validateResumeFile, UploadValidationError } from "@/lib/storage/files";
import { makePdf } from "../helpers";

const pdfBuffer = makePdf(["Jane Doe", "jane@example.com", "Skills", "TypeScript, Node.js, PostgreSQL"]);

// Minimal fake DOCX: zip magic + a word/ entry name in the first bytes.
function fakeDocx(): Buffer {
  const head = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("word/document.xml".padEnd(4092, " "))]);
  return head;
}

describe("resume file validation", () => {
  it("accepts a valid PDF by extension and magic bytes", () => {
    const r = validateResumeFile("cv.pdf", "application/pdf", pdfBuffer);
    expect(r.fileType).toBe("pdf");
    expect(r.size).toBe(pdfBuffer.length);
  });

  it("accepts a valid DOCX (zip magic + word/ part)", () => {
    const r = validateResumeFile("cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fakeDocx());
    expect(r.fileType).toBe("docx");
  });

  it("rejects unsupported extensions", () => {
    expect(() => validateResumeFile("cv.exe", "application/octet-stream", pdfBuffer)).toThrow(UploadValidationError);
    expect(() => validateResumeFile("notes.txt", "text/plain", Buffer.from("hello"))).toThrow(/PDF or DOCX/);
  });

  it("rejects content that does not match the extension (magic bytes)", () => {
    expect(() => validateResumeFile("fake.pdf", "application/pdf", Buffer.from("not a pdf at all"))).toThrow(/does not match/);
  });

  it("rejects empty and oversized files", () => {
    expect(() => validateResumeFile("empty.pdf", "application/pdf", Buffer.alloc(0))).toThrow(/empty/);
    const big = Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(6 * 1024 * 1024)]);
    expect(() => validateResumeFile("big.pdf", "application/pdf", big)).toThrow(/too large/);
  });

  it("rejects zip files without a word/ part claiming to be docx", () => {
    const zipNoWord = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("xl/worksheets/sheet1.xml".padEnd(4092, " "))]);
    expect(() => validateResumeFile("sheet.docx", "application/…", zipNoWord)).toThrow(/invalid or corrupted/);
  });

  it("ignores the client-supplied MIME type", () => {
    // Wrong MIME but correct magic bytes must still pass.
    const r = validateResumeFile("cv.pdf", "text/html", pdfBuffer);
    expect(r.fileType).toBe("pdf");
  });
});
