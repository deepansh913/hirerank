"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPatch, apiPost } from "@/lib/api-client";

/**
 * Resume builder mutations. These used to call `src/services/resume-builder/**`
 * directly; they now call the Render API, which runs the same service code. The
 * exported signatures are unchanged, so every component that imports them keeps
 * working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };

export async function createResumeAction(input: {
  title?: string;
  template?: string;
  prefill?: boolean;
}): Promise<ActionResult<{ resumeId: string }>> {
  const result = await apiPost<ActionResult<{ resumeId: string }>>("/api/resume-builder", input);
  if (result.ok) revalidatePath("/candidate/resume-builder");
  return result;
}

export async function updateResumeAction(
  id: string,
  input: { title?: string; template?: string; content?: unknown },
): Promise<ActionResult> {
  const result = await apiPatch<ActionResult>(`/api/resume-builder/${id}`, input);
  if (result.ok) {
    revalidatePath(`/candidate/resume-builder/${id}`);
    revalidatePath("/candidate/resume-builder");
  }
  return result;
}

export async function deleteResumeAction(id: string): Promise<ActionResult> {
  const result = await apiDelete<ActionResult>(`/api/resume-builder/${id}`);
  if (result.ok) revalidatePath("/candidate/resume-builder");
  return result;
}
