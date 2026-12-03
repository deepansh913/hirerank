"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPatch, apiPost } from "@/lib/api-client";
import type { ActionResult } from "@/actions/candidate";

/**
 * HR / recruiter mutations. These used to call `src/services/**` and Prisma
 * directly; they now call the Render API, which runs the same service code. The
 * exported signatures are unchanged, so every component that imports them keeps
 * working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

/** FormData arrives from the browser; the API speaks JSON. */
function toObject(formData: FormData): Record<string, unknown> {
  return Object.fromEntries(formData.entries());
}

export async function saveCompany(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/hr/company", toObject(formData));
  if (result.ok) revalidatePath("/hr/company");
  return result;
}

export async function saveJob(formData: FormData, jobId?: string): Promise<ActionResult> {
  const body = toObject(formData);
  const result = jobId
    ? await apiPatch<ActionResult>(`/api/hr/jobs/${jobId}`, body)
    : await apiPost<ActionResult>("/api/hr/jobs", body);
  if (result.ok) {
    revalidatePath("/hr/jobs");
    if (jobId) revalidatePath(`/hr/jobs/${jobId}`);
  }
  return result;
}

export async function setJobStatus(jobId: string, status: "DRAFT" | "PUBLISHED" | "CLOSED"): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/hr/jobs/${jobId}/status`, { status });
  if (result.ok) {
    revalidatePath("/hr/jobs");
    revalidatePath(`/hr/jobs/${jobId}`);
  }
  return result;
}

export async function deleteJob(jobId: string): Promise<ActionResult> {
  const result = await apiDelete<ActionResult>(`/api/hr/jobs/${jobId}`);
  if (result.ok) revalidatePath("/hr/jobs");
  return result;
}

export async function duplicateJob(jobId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/hr/jobs/${jobId}/duplicate`);
  if (result.ok) revalidatePath("/hr/jobs");
  return result;
}

export async function updateApplicationStatus(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult & { applicationId?: string }>("/api/hr/applications/status", toObject(formData));
  if (result.ok) {
    if (result.applicationId) revalidatePath(`/hr/candidates/${result.applicationId}`);
    revalidatePath("/hr/pipeline");
    revalidatePath("/hr/dashboard");
  }
  return result;
}

export async function saveNote(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/hr/applications/notes", toObject(formData));
  if (result.ok) {
    const applicationId = String(formData.get("applicationId") ?? "");
    if (applicationId) revalidatePath(`/hr/candidates/${applicationId}`);
  }
  return result;
}

export async function deleteNote(noteId: string, applicationId: string): Promise<ActionResult> {
  const result = await apiDelete<ActionResult>(`/api/hr/applications/${applicationId}/notes/${noteId}`);
  if (result.ok) revalidatePath(`/hr/candidates/${applicationId}`);
  return result;
}

export async function scheduleInterview(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/hr/applications/interviews", toObject(formData));
  if (result.ok) {
    const applicationId = String(formData.get("applicationId") ?? "");
    if (applicationId) revalidatePath(`/hr/candidates/${applicationId}`);
  }
  return result;
}

export async function saveInterviewFeedback(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult & { applicationId?: string }>("/api/hr/interviews/feedback", toObject(formData));
  if (result.ok && result.applicationId) revalidatePath(`/hr/candidates/${result.applicationId}`);
  return result;
}

export async function rescoreApplication(applicationId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/hr/applications/${applicationId}/rescore`);
  if (result.ok) revalidatePath(`/hr/candidates/${applicationId}`);
  return result;
}