"use server";

import { requireHR, AuthError } from "@/lib/auth/guards";
import {
  AiToolError,
  draftCandidateEmail,
  generateInterviewQuestions,
} from "@/services/ai/tools";

type ToolResult = { ok: true; text: string; provider: string; model: string | null } | { ok: false; error: string };

function handleError(err: unknown): { ok: false; error: string } {
  if (err instanceof AiToolError) return { ok: false, error: err.message };
  if (err instanceof AuthError) return { ok: false, error: "Sign in required." };
  console.error("[ai-tools action]", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function generateInterviewQuestionsAction(applicationId: string): Promise<ToolResult> {
  try {
    const session = await requireHR();
    const result = await generateInterviewQuestions(session.userId, applicationId);
    return { ok: true, text: result.text, provider: result.provider, model: result.model };
  } catch (err) {
    return handleError(err);
  }
}

export async function draftCandidateEmailAction(applicationId: string, purpose: string): Promise<ToolResult> {
  try {
    const session = await requireHR();
    const result = await draftCandidateEmail(session.userId, applicationId, purpose);
    return { ok: true, text: result.text, provider: result.provider, model: result.model };
  } catch (err) {
    return handleError(err);
  }
}