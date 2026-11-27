import { randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile, unlink, stat } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

export const ALLOWED_RESUME_TYPES = [
  { ext: "pdf", mime: "application/pdf", magic: [0x25, 0x50, 0x44, 0x46] }, // %PDF
  { ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", magic: [0x50, 0x4b, 0x03, 0x04] }, // PK\x03\x04 (zip)
] as const;

export type ResumeFileType = "pdf" | "docx";

export interface ValidatedUpload {
  buffer: Buffer;
  fileType: ResumeFileType;
  size: number;
  safeFilename: string; // random server-generated name, never the original
}

export class UploadValidationError extends Error {}

function startsWith(bytes: Buffer, magic: readonly number[]): boolean {
  return magic.every((b, i) => bytes[i] === b);
}

/**
 * Validates an uploaded resume: extension, size, and magic bytes.
 * Never trusts the client-supplied MIME type or filename.
 */
export function validateResumeFile(filename: string, mimeType: string, buffer: Buffer): Omit<ValidatedUpload, "safeFilename"> {
  const maxBytes = env.maxResumeSizeMb() * 1024 * 1024;
  if (buffer.length === 0) throw new UploadValidationError("The file is empty.");
  if (buffer.length > maxBytes) {
    throw new UploadValidationError(
      `File is too large. Maximum allowed size is ${env.maxResumeSizeMb()} MB.`,
    );
  }
  const lower = filename.toLowerCase();
  const byExt = ALLOWED_RESUME_TYPES.find((t) => lower.endsWith(`.${t.ext}`));
  if (!byExt) {
    throw new UploadValidationError("Unsupported file type. Please upload a PDF or DOCX file.");
  }
  if (!startsWith(buffer, byExt.magic)) {
    throw new UploadValidationError(
      "The file content does not match its extension. The file may be corrupted or renamed.",
    );
  }
  // DOCX is a zip — check it actually contains a word/ document part.
  if (byExt.ext === "docx") {
    const head = buffer.subarray(0, 4096).toString("latin1");
    if (!head.includes("word/")) {
      throw new UploadValidationError("The DOCX file appears to be invalid or corrupted.");
    }
  }
  void mimeType; // intentionally unused: MIME type is client-controlled
  return { buffer, fileType: byExt.ext, size: buffer.length };
}

function storageRoot(): string {
  return path.resolve(process.cwd(), env.resumeStorageDir());
}

/** Persist a validated upload under a random name inside the storage dir. */
export async function storeResumeFile(fileType: ResumeFileType, buffer: Buffer): Promise<string> {
  const root = storageRoot();
  await mkdir(root, { recursive: true });
  const safeName = `${randomUUID()}.${fileType}`;
  const dest = path.join(root, safeName);
  // Guard against path traversal: the resolved path must stay inside the storage root.
  if (!path.resolve(dest).startsWith(root + path.sep)) {
    throw new UploadValidationError("Invalid storage path.");
  }
  await writeFile(dest, buffer);
  return dest;
}

export async function readResumeFile(storagePath: string): Promise<Buffer> {
  const root = storageRoot();
  const resolved = path.resolve(process.cwd(), storagePath);
  if (!resolved.startsWith(root + path.sep)) {
    throw new UploadValidationError("Invalid storage path.");
  }
  return readFile(resolved);
}

export async function deleteResumeFile(storagePath: string): Promise<void> {
  const root = storageRoot();
  const resolved = path.resolve(process.cwd(), storagePath);
  if (!resolved.startsWith(root + path.sep)) return; // never delete outside the storage root
  try {
    await unlink(resolved);
  } catch {
    // already gone — nothing to do
  }
}

export async function resumeFileExists(storagePath: string): Promise<boolean> {
  try {
    await stat(path.resolve(process.cwd(), storagePath));
    return true;
  } catch {
    return false;
  }
}
