import { Router } from "express";
import { requireHR } from "@/lib/auth/guards";
import {
  AiToolError,
  draftCandidateEmail,
  generateInterviewQuestions,
} from "@/services/ai/tools";
import { errorBody, errorStatus, json } from "../lib/http";

export const aiToolsRouter = Router();

aiToolsRouter.post("/interview-questions", async (req, res) => {
  let userId: string;
  try {
    const session = await requireHR();
    userId = session.userId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    const result = await generateInterviewQuestions(userId, String(req.body?.applicationId ?? ""));
    json(res, 200, { ok: true, text: result.text, provider: result.provider, model: result.model });
  } catch (err) {
    if (err instanceof AiToolError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] interview questions:", err);
    json(res, 500, { ok: false, error: "Something went wrong. Please try again." });
  }
});

aiToolsRouter.post("/email", async (req, res) => {
  let userId: string;
  try {
    const session = await requireHR();
    userId = session.userId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    const result = await draftCandidateEmail(
      userId,
      String(req.body?.applicationId ?? ""),
      String(req.body?.purpose ?? ""),
    );
    json(res, 200, { ok: true, text: result.text, provider: result.provider, model: result.model });
  } catch (err) {
    if (err instanceof AiToolError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] draft email:", err);
    json(res, 500, { ok: false, error: "Something went wrong. Please try again." });
  }
});