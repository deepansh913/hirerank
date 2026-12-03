"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPost } from "@/lib/api-client";

/**
 * Portfolio mutations. These used to call `src/services/portfolio/**` directly;
 * they now call the Render API, which runs the same service code. The exported
 * signatures are unchanged, so every component that imports them keeps working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };

export async function addProjectAction(input: {
  title: string;
  description?: string;
  repoUrl?: string;
  demoUrl?: string;
  techStack?: string[];
}): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/portfolio/projects", input);
  if (result.ok) revalidatePath("/candidate/profile");
  return result;
}

export async function verifyProjectAction(projectId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/portfolio/projects/${projectId}/verify`);
  if (result.ok) revalidatePath("/candidate/profile");
  return result;
}

export async function deleteProjectAction(projectId: string): Promise<ActionResult> {
  const result = await apiDelete<ActionResult>(`/api/portfolio/projects/${projectId}`);
  if (result.ok) revalidatePath("/candidate/profile");
  return result;
}
