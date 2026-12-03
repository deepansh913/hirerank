"use server";

import { apiPost } from "@/lib/api-client";

/**
 * AI tool actions. These used to call `src/services/ai/**` directly; they now
 * call the Render API, which runs the same service code. The exported signatures
 * are unchanged, so every component that imports them keeps working.
 */

type ToolResult = { ok: true; text: string; provider: string; model: string | null } | { ok: false; error: string };

export async function generateInterviewQuestionsAction(applicationId: string): Promise<ToolResult> {
  return apiPost<ToolResult>("/api/ai-tools/interview-questions", { applicationId });
}

export async function draftCandidateEmailAction(applicationId: string, purpose: string): Promise<ToolResult> {
  return apiPost<ToolResult>("/api/ai-tools/email", { applicationId, purpose });
}
