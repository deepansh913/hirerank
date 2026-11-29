// ATS audit service — ownership-scoped access to resume audits.

import { prisma } from "@/lib/db/prisma";
import { auditResumeText, type AtsAuditResult } from "./audit";

export class AtsServiceError extends Error {
  code: "NOT_FOUND" | "NO_TEXT";
  constructor(code: AtsServiceError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

/** Audit one of the candidate's own resumes. */
export async function auditResume(candidateId: string, resumeId: string): Promise<AtsAuditResult> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, candidateId },
    select: { extractedText: true, parsingStatus: true },
  });
  if (!resume) throw new AtsServiceError("NOT_FOUND", "Resume not found.");
  if (!resume.extractedText || resume.extractedText.trim().length === 0) {
    throw new AtsServiceError("NO_TEXT", "This resume has no extracted text to audit yet.");
  }
  return auditResumeText(resume.extractedText);
}

/** Audit raw text (used by the Resume Maker preview and paste-to-audit). */
export function auditText(text: string): AtsAuditResult {
  return auditResumeText(text);
}