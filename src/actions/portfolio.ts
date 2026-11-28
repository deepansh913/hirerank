"use server";

import { revalidatePath } from "next/cache";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import {
  PortfolioServiceError,
  addProject,
  deleteProject,
  verifyProject,
} from "@/services/portfolio/service";

type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };

function handleError(err: unknown): { ok: false; error: string } {
  if (err instanceof PortfolioServiceError) return { ok: false, error: err.message };
  if (err instanceof AuthError) return { ok: false, error: "Sign in required." };
  console.error("[portfolio action]", err);
  return { ok: false, error: "Something went wrong. Please try again." };
}

export async function addProjectAction(input: {
  title: string;
  description?: string;
  repoUrl?: string;
  demoUrl?: string;
  techStack?: string[];
}): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await addProject(candidateId, input);
    revalidatePath("/candidate/profile");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function verifyProjectAction(projectId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await verifyProject(candidateId, projectId);
    revalidatePath("/candidate/profile");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function deleteProjectAction(projectId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await deleteProject(candidateId, projectId);
    revalidatePath("/candidate/profile");
    return { ok: true };
  } catch (err) {
    return handleError(err);
  }
}