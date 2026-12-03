import { Router } from "express";
import { requireCandidateProfile } from "@/lib/auth/guards";
import {
  ResumeBuilderError,
  createResumeDocument,
  updateResumeDocument,
  deleteResumeDocument,
} from "@/services/resume-builder/service";
import { errorBody, errorStatus, json } from "../lib/http";

export const resumeBuilderRouter = Router();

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

resumeBuilderRouter.post("/", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    const doc = await createResumeDocument(candidateId, {
      title: req.body?.title === undefined ? undefined : String(req.body.title),
      template: req.body?.template === undefined ? undefined : String(req.body.template),
      prefill: req.body?.prefill === undefined ? undefined : Boolean(req.body.prefill),
    });
    json(res, 200, { ok: true, resumeId: doc.id });
  } catch (err) {
    if (err instanceof ResumeBuilderError) {
      json(res, errorStatus(err), errorBody(err, "Could not create the resume."));
      return;
    }
    console.error("[api] resume create:", err);
    json(res, 500, { ok: false, error: "Could not create the resume." });
  }
});

resumeBuilderRouter.patch("/:id", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    const input: { title?: string; template?: string; content?: unknown } = {};
    if (req.body?.title !== undefined) input.title = String(req.body.title);
    if (req.body?.template !== undefined) input.template = String(req.body.template);
    if (req.body?.content !== undefined) input.content = req.body.content;
    await updateResumeDocument(candidateId, req.params.id, input);
    json(res, 200, { ok: true });
  } catch (err) {
    if (err instanceof ResumeBuilderError) {
      json(res, errorStatus(err), errorBody(err, "Could not update the resume."));
      return;
    }
    console.error("[api] resume update:", err);
    json(res, 500, { ok: false, error: "Could not update the resume." });
  }
});

resumeBuilderRouter.delete("/:id", async (req, res) => {
  const candidateId = await candidate(res);
  if (!candidateId) return;
  try {
    await deleteResumeDocument(candidateId, req.params.id);
    json(res, 200, { ok: true });
  } catch (err) {
    if (err instanceof ResumeBuilderError) {
      json(res, errorStatus(err), errorBody(err, "Could not delete the resume."));
      return;
    }
    console.error("[api] resume delete:", err);
    json(res, 500, { ok: false, error: "Could not delete the resume." });
  }
});
