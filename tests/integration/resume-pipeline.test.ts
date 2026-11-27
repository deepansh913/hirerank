// Integration tests for the resume pipeline: upload validation (magic bytes,
// size, extension), PDF text extraction, heuristic parsing, and storage
// path-traversal guards.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { rm } from "node:fs/promises";
import {
  validateResumeFile,
  storeResumeFile,
  readResumeFile,
  deleteResumeFile,
  UploadValidationError,
} from "@/lib/storage/files";
import { extractText, ExtractionError } from "@/services/resume/extraction/extract";
import { parseResumeText } from "@/services/resume/parsing/parse";
import { makePdf } from "../helpers";

const RESUME_LINES = [
  "Alice Johnson",
  "alice@example.com | +1 555 0100 | Berlin, Germany",
  "Summary",
  "Backend engineer with 6 years of experience building distributed systems.",
  "Skills",
  "TypeScript, Node.js, PostgreSQL, Docker, AWS, Redis",
  "Experience",
  "Senior Engineer | Acme | 2019 - Present",
  "Built REST APIs with Node.js and PostgreSQL.",
  "Education",
  "B.Sc. Computer Science | TU Berlin | 2013 - 2017",
];

beforeAll(() => {
  // Keep test artifacts out of the real storage directory.
  process.env.RESUME_STORAGE_DIR = "storage/.test-tmp";
});

afterAll(async () => {
  await rm("storage/.test-tmp", { recursive: true, force: true });
});

describe("validateResumeFile", () => {
  it("accepts a real PDF (extension + %PDF magic bytes)", () => {
    const buf = makePdf(RESUME_LINES);
    const v = validateResumeFile("resume.pdf", "application/pdf", buf);
    expect(v.fileType).toBe("pdf");
    expect(v.size).toBe(buf.length);
  });

  it("accepts .PDF regardless of case and ignores the client MIME type", () => {
    const buf = makePdf(RESUME_LINES);
    const v = validateResumeFile("CV.PDF", "text/plain", buf);
    expect(v.fileType).toBe("pdf");
  });

  it("rejects unsupported extensions", () => {
    const buf = makePdf(RESUME_LINES);
    expect(() => validateResumeFile("notes.txt", "text/plain", buf)).toThrow(UploadValidationError);
    expect(() => validateResumeFile("evil.exe", "application/octet-stream", buf)).toThrow(/unsupported/i);
  });

  it("rejects a .pdf file whose content is not a PDF", () => {
    const buf = Buffer.from("this is definitely not a pdf", "utf8");
    expect(() => validateResumeFile("fake.pdf", "application/pdf", buf)).toThrow(/does not match/i);
  });

  it("rejects empty files", () => {
    expect(() => validateResumeFile("empty.pdf", "application/pdf", Buffer.alloc(0))).toThrow(/empty/i);
  });

  it("rejects files above the size cap", () => {
    const maxBytes = Number(process.env.MAX_RESUME_SIZE_MB ?? "5") * 1024 * 1024;
    const buf = Buffer.alloc(maxBytes + 1, 0x25); // starts with % but too big
    expect(() => validateResumeFile("big.pdf", "application/pdf", buf)).toThrow(/too large/i);
  });

  it("rejects a .docx (zip) without a word/ document part", () => {
    const buf = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(512, 0x41)]);
    expect(() => validateResumeFile("fake.docx", "application/vnd.ms-word", buf)).toThrow(/invalid or corrupted/i);
  });
});

describe("extractText + parseResumeText", () => {
  it("extracts the text of a generated PDF", async () => {
    const buf = makePdf(RESUME_LINES);
    const text = await extractText("pdf", buf);
    expect(text).toContain("Alice Johnson");
    expect(text).toContain("PostgreSQL");
    expect(text.length).toBeGreaterThan(100);
  });

  it("throws ExtractionError for a corrupt PDF", async () => {
    const buf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(64, 0x00)]);
    await expect(extractText("pdf", buf)).rejects.toBeInstanceOf(ExtractionError);
  });

  it("parses name, contact, skills, and years of experience", () => {
    const text = RESUME_LINES.join("\n");
    const parsed = parseResumeText(text);
    expect(parsed.name).toBe("Alice Johnson");
    expect(parsed.email).toBe("alice@example.com");
    expect(parsed.skills).toEqual(expect.arrayContaining(["TypeScript", "Node.js", "PostgreSQL", "Docker", "AWS"]));
    expect(parsed.yearsOfExperience).toBe(6);
    expect(parsed.experience.length).toBeGreaterThan(0);
    expect(parsed.education.length).toBeGreaterThan(0);
    expect(parsed.unknownFields).not.toContain("name");
    expect(parsed.unknownFields).not.toContain("skills");
  });

  it("never throws on garbage input and reports unknown fields", () => {
    const parsed = parseResumeText("??? ###\n\n");
    expect(parsed.skills).toEqual([]);
    expect(parsed.unknownFields.length).toBeGreaterThan(0);
  });
});

describe("resume file storage", () => {
  it("stores under a random name and reads it back", async () => {
    const buf = makePdf(RESUME_LINES);
    const p = await storeResumeFile("pdf", buf);
    expect(p).toMatch(/[0-9a-f-]{36}\.pdf$/);
    const back = await readResumeFile(p);
    expect(back.equals(buf)).toBe(true);
    await deleteResumeFile(p);
  });

  it("refuses to read or delete paths outside the storage root", async () => {
    await expect(readResumeFile("../.env")).rejects.toBeInstanceOf(UploadValidationError);
    await expect(readResumeFile("../../etc/passwd")).rejects.toBeInstanceOf(UploadValidationError);
    // delete outside root is a silent no-op (must not throw or delete)
    await deleteResumeFile("../package.json");
  });
});
