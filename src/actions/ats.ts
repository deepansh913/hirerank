"use server";

import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { AtsServiceError, auditResume } from "@/services/ats/service";
import type { AtsAuditResult } from "@/services/ats/audit";

export async function runAtsAuditAction(resumeId: string): Promise<
  { ok: true; audit: AtsAuditResult } | { ok: false; error: string }
> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const audit = await auditResume(candidateId, resumeId);
    return { ok: true, audit };
  } catch (err) {
    if (err instanceof AtsServiceError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: "Sign in required." };
    console.error("[ats action]", err);
    return { ok: false, error: "Audit failed. Please try again." };
  }
}