"use server";

import { revalidatePath } from "next/cache";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import {
  ResumeBuilderError,
  createResumeDocument,
  updateResumeDocument,
  deleteResumeDocument,
} from "@/services/resume-builder/service";

type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };

function handleError(err: unknown): { ok: false; error: string } {
  if (err instanceof ResumeBuilderError) return { ok: false, error: err.message };
  if (err instanceof AuthError) return { ok: false, error: "Sign in required." };
  console.error("[resume-builder action]", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function createResumeAction(input: {
  title?: string;
  template?: string;
  prefill?: boolean;
}): Promise<ActionResult<{ resumeId: string }>> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const doc = await createResumeDocument(candidateId, input);
    revalidatePath("/candidate/resume-builder");
    return { ok: true, resumeId: doc.id };
  } catch (err) {
    return handleError(err);
  }
}

export async function updateResumeAction(
  id: string,
  input: { title?: string; template?: string; content?: unknown },
): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await updateResumeDocument(candidateId, id, input);
    revalidatePath(`/candidate/resume-builder/${id}`);
    revalidatePath("/candidate/resume-builder");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function deleteResumeAction(id: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await deleteResumeDocument(candidateId, id);
    revalidatePath("/candidate/resume-builder");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}