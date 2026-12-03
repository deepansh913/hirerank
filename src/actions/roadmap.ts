"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPost } from "@/lib/api-client";

/**
 * Roadmap mutations. These used to call `src/services/roadmap/**` directly;
 * they now call the Render API, which runs the same service code. The exported
 * signatures are unchanged, so every component that imports them keeps working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string; code?: string };

export async function createManualRoadmapAction(input: { targetRole: string }): Promise<ActionResult<{ roadmapId: string }>> {
  const result = await apiPost<ActionResult<{ roadmapId: string }>>("/api/roadmaps", { targetRole: input.targetRole });
  if (result.ok) revalidatePath("/candidate/roadmaps");
  return result;
}

export async function prepareForJobAction(jobId: string): Promise<ActionResult<{ roadmapId: string }>> {
  const result = await apiPost<ActionResult<{ roadmapId: string }>>("/api/roadmaps/from-job", { jobId });
  if (result.ok) {
    revalidatePath("/candidate/roadmaps");
    revalidatePath(`/candidate/jobs/${jobId}`);
  }
  return result;
}

export async function updateTaskStatusAction(
  roadmapId: string,
  taskKey: string,
  status: string,
): Promise<ActionResult<{ percent: number; roadmapStatus: string }>> {
  const result = await apiPost<ActionResult<{ percent: number; roadmapStatus: string }>>(
    `/api/roadmaps/${roadmapId}/tasks`,
    { taskKey, status },
  );
  if (result.ok) {
    revalidatePath(`/candidate/roadmaps/${roadmapId}`);
    revalidatePath("/candidate/roadmaps");
  }
  return result;
}

export async function regenerateRoadmapAction(roadmapId: string): Promise<ActionResult<{ roadmapId: string }>> {
  const result = await apiPost<ActionResult<{ roadmapId: string }>>(`/api/roadmaps/${roadmapId}/regenerate`);
  if (result.ok) revalidatePath("/candidate/roadmaps");
  return result;
}

export async function archiveRoadmapAction(roadmapId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/roadmaps/${roadmapId}/archive`);
  if (result.ok) revalidatePath("/candidate/roadmaps");
  return result;
}

export async function deleteRoadmapAction(roadmapId: string): Promise<ActionResult> {
  const result = await apiDelete<ActionResult>(`/api/roadmaps/${roadmapId}`);
  if (result.ok) revalidatePath("/candidate/roadmaps");
  return result;
}