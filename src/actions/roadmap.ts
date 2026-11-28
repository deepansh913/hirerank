"use server";

import { revalidatePath } from "next/cache";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import {
  RoadmapServiceError,
  createManualRoadmap,
  createRoadmapFromJob,
  updateTaskStatus,
  regenerateRoadmap,
  archiveRoadmap,
  deleteRoadmap,
} from "@/services/roadmap/service";

type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string; code?: string };

function handleError(err: unknown): { ok: false; error: string; code?: string } {
  if (err instanceof RoadmapServiceError) {
    return { ok: false, error: err.message, code: err.code };
  }
  if (err instanceof AuthError) {
    return { ok: false, error: "Sign in required." };
  }
  console.error("[roadmap action]", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function createManualRoadmapAction(input: { targetRole: string }): Promise<ActionResult<{ roadmapId: string }>> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const roadmap = await createManualRoadmap(candidateId, input.targetRole);
    revalidatePath("/candidate/roadmaps");
    return { ok: true, roadmapId: roadmap.id };
  } catch (err) {
    return handleError(err);
  }
}

export async function prepareForJobAction(jobId: string): Promise<ActionResult<{ roadmapId: string }>> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const roadmap = await createRoadmapFromJob(candidateId, jobId);
    revalidatePath("/candidate/roadmaps");
    revalidatePath(`/candidate/jobs/${jobId}`);
    return { ok: true, roadmapId: roadmap.id };
  } catch (err) {
    return handleError(err);
  }
}

export async function updateTaskStatusAction(
  roadmapId: string,
  taskKey: string,
  status: string,
): Promise<ActionResult<{ percent: number; roadmapStatus: string }>> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const result = await updateTaskStatus(candidateId, roadmapId, taskKey, status);
    revalidatePath(`/candidate/roadmaps/${roadmapId}`);
    revalidatePath("/candidate/roadmaps");
    return { ok: true, percent: result.percent, roadmapStatus: result.roadmapStatus };
  } catch (err) {
    return handleError(err);
  }
}

export async function regenerateRoadmapAction(roadmapId: string): Promise<ActionResult<{ roadmapId: string }>> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const roadmap = await regenerateRoadmap(candidateId, roadmapId);
    revalidatePath("/candidate/roadmaps");
    return { ok: true, roadmapId: roadmap.id };
  } catch (err) {
    return handleError(err);
  }
}

export async function archiveRoadmapAction(roadmapId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await archiveRoadmap(candidateId, roadmapId);
    revalidatePath("/candidate/roadmaps");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function deleteRoadmapAction(roadmapId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await deleteRoadmap(candidateId, roadmapId);
    revalidatePath("/candidate/roadmaps");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}
