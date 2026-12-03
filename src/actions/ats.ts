"use server";

import { apiPost } from "@/lib/api-client";
import type { AtsAuditResult } from "@/services/ats/audit";

/** Runs the 100-point ATS audit on one of the candidate's own resumes. */
export async function runAtsAuditAction(resumeId: string): Promise<
  { ok: true; audit: AtsAuditResult } | { ok: false; error: string }
> {
  return apiPost<{ ok: true; audit: AtsAuditResult } | { ok: false; error: string }>("/api/ats/audit", {
    resumeId,
  });
}