import { Router } from "express";
import { requireCandidateProfile } from "@/lib/auth/guards";
import {
  createManualRoadmap,
  createRoadmapFromJob,
  updateTaskStatus,
  regenerateRoadmap,
  archiveRoadmap,
  deleteRoadmap,
} from "@/services/roadmap/service";
import { errorBody, errorStatus, json } from "../lib/http";

export const roadmapsRouter = Router();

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

roadmapsRouter.post("/", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    const roadmap = await createManualRoadmap(candidateId, String(req.body?.targetRole ?? ""));
    json(res, 200, { ok: true, roadmapId: roadmap.id });
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Could not create the roadmap."));
  }
});

roadmapsRouter.post("/from-job", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    const roadmap = await createRoadmapFromJob(candidateId, String(req.body?.jobId ?? ""));
    json(res, 200, { ok: true, roadmapId: roadmap.id });
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Could not build the roadmap."));
  }
});

roadmapsRouter.post("/:roadmapId/tasks", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    const result = await updateTaskStatus(
      candidateId,
      req.params.roadmapId,
      String(req.body?.taskKey ?? ""),
      String(req.body?.status ?? ""),
    );
    json(res, 200, { ok: true, percent: result.percent, roadmapStatus: result.roadmapStatus });
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Could not update the task."));
  }
});

roadmapsRouter.post("/:roadmapId/regenerate", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    const roadmap = await regenerateRoadmap(candidateId, req.params.roadmapId);
    json(res, 200, { ok: true, roadmapId: roadmap.id });
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Could not regenerate the roadmap."));
  }
});

roadmapsRouter.post("/:roadmapId/archive", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    await archiveRoadmap(candidateId, req.params.roadmapId);
    json(res, 200, { ok: true });
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Could not archive the roadmap."));
  }
});

roadmapsRouter.delete("/:roadmapId", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    await deleteRoadmap(candidateId, req.params.roadmapId);
    json(res, 200, { ok: true });
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Could not delete the roadmap."));
  }
});