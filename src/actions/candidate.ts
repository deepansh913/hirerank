"use server";

import { revalidatePath } from "next/cache";
import { apiGet, apiPost } from "@/lib/api-client";

/**
 * Candidate mutations. These used to call `src/services/**` and Prisma directly;
 * they now call the Render API, which runs the same service code. The exported
 * signatures are unchanged, so every component that imports them keeps working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** FormData arrives from the browser; the API speaks JSON. */
function toObject(formData: FormData): Record<string, unknown> {
  return Object.fromEntries(formData.entries());
}

export async function saveProfile(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/candidate/profile", toObject(formData));
  if (result.ok) {
    revalidatePath("/candidate/profile");
    revalidatePath("/candidate/dashboard");
  }
  return result;
}

/** Compute profile completion percentage from real data. */
export async function getProfileCompletion(_candidateId: string): Promise<number> {
  // The API resolves the candidate from the session, so the argument is unused.
  const result = await apiGet<{ ok: boolean; percent?: number }>("/api/candidate/profile/completion");
  return result.percent ?? 0;
}

export async function deleteResume(resumeId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/candidate/resumes/${resumeId}/delete`);
  if (result.ok) revalidatePath("/candidate/resumes");
  return result;
}

export async function setDefaultResume(resumeId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/candidate/resumes/${resumeId}/default`);
  if (result.ok) revalidatePath("/candidate/resumes");
  return result;
}

export async function correctParsedResume(resumeId: string, formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/candidate/resumes/${resumeId}/correct`, toObject(formData));
  if (result.ok) revalidatePath("/candidate/resumes");
  return result;
}

export async function toggleSaveJob(jobId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/candidate/jobs/${jobId}/save`);
  if (result.ok) revalidatePath("/candidate/saved-jobs");
  return result;
}

export async function applyToJob(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/candidate/jobs/apply", toObject(formData));
  if (result.ok) {
    revalidatePath("/candidate/applications");
    revalidatePath("/candidate/dashboard");
    revalidatePath("/candidate/jobs");
  }
  return result;
}

export async function withdrawApplication(applicationId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/candidate/applications/${applicationId}/withdraw`);
  if (result.ok) {
    revalidatePath("/candidate/applications");
    revalidatePath("/candidate/dashboard");
  }
  return result;
}