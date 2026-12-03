import { Router } from "express";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { AtsServiceError, auditResume } from "@/services/ats/service";
import { errorBody, errorStatus, json } from "../lib/http";

export const atsRouter = Router();

atsRouter.post("/audit", async (req, res) => {
  let candidateId: string;
  try {
    const r = await requireCandidateProfile();
    candidateId = r.candidateId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    const audit = await auditResume(candidateId, String(req.body?.resumeId ?? ""));
    json(res, 200, { ok: true, audit });
  } catch (err) {
    if (err instanceof AtsServiceError) {
      json(res, errorStatus(err), { ok: false, error: err.message, code: err.code });
      return;
    }
    console.error("[api] ats audit:", err);
    json(res, 500, { ok: false, error: "Audit failed. Please try again." });
  }
});