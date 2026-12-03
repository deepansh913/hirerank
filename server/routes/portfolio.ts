import { Router } from "express";
import { requireCandidateProfile } from "@/lib/auth/guards";
import {
  PortfolioServiceError,
  addProject,
  verifyProject,
  deleteProject,
} from "@/services/portfolio/service";
import { errorBody, errorStatus, json } from "../lib/http";

export const portfolioRouter = Router();

/** Resolves the candidate, or writes the auth error and returns null. */
async function candidate(res: import("express").Response): Promise<string | null> {
  try {
    const r = await requireCandidateProfile();
    return r.candidateId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return null;
  }
}

portfolioRouter.post("/projects", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    await addProject(candidateId, {
      title: String(req.body?.title ?? ""),
      description: req.body?.description === undefined ? undefined : String(req.body.description),
      repoUrl: req.body?.repoUrl === undefined ? undefined : String(req.body.repoUrl),
      demoUrl: req.body?.demoUrl === undefined ? undefined : String(req.body.demoUrl),
      techStack: Array.isArray(req.body?.techStack)
        ? req.body.techStack.map((t: unknown) => String(t))
        : undefined,
    });
    json(res, 200, { ok: true });
  } catch (err) {
    if (err instanceof PortfolioServiceError) {
      json(res, errorStatus(err), errorBody(err, "Could not add the project."));
      return;
    }
    console.error("[api] portfolio add project:", err);
    json(res, 500, { ok: false, error: "Could not add the project." });
  }
});

portfolioRouter.post("/projects/:projectId/verify", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    await verifyProject(candidateId, req.params.projectId);
    json(res, 200, { ok: true });
  } catch (err) {
    if (err instanceof PortfolioServiceError) {
      json(res, errorStatus(err), errorBody(err, "Could not verify the project."));
      return;
    }
    console.error("[api] portfolio verify project:", err);
    json(res, 500, { ok: false, error: "Could not verify the project." });
  }
});

portfolioRouter.delete("/projects/:projectId", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    await deleteProject(candidateId, req.params.projectId);
    json(res, 200, { ok: true });
  } catch (err) {
    if (err instanceof PortfolioServiceError) {
      json(res, errorStatus(err), errorBody(err, "Could not delete the project."));
      return;
    }
    console.error("[api] portfolio delete project:", err);
    json(res, 500, { ok: false, error: "Could not delete the project." });
  }
});
