import { Router } from "express";
import { z } from "zod";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { AssistantServiceError, chatTurn, deleteConversation } from "@/services/assistant/service";
import { checkAssistantStatus } from "@/services/assistant/provider";
import { CHAT_MODES } from "@/lib/types";
import { MAX_USER_MESSAGE_LENGTH } from "@/services/assistant/prompts";
import { authStatus, clientIp, errorBody, errorStatus, json } from "../lib/http";

export const assistantRouter = Router();

const bodySchema = z.object({
  conversationId: z.string().cuid().optional().nullable(),
  mode: z.enum(CHAT_MODES),
  message: z.string().min(1).max(MAX_USER_MESSAGE_LENGTH + 100),
  regenerate: z.boolean().optional(),
});

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

// POST /api/assistant/chat — streaming SSE chat turn.
// Express streams the same event shapes the Next.js route produced, so the
// browser client needs no changes.
assistantRouter.post("/chat", async (req, res) => {
  if (!checkRateLimit(`assistant-chat:${clientIp(req)}`, { limit: 30, windowMs: 60_000 })) {
    json(res, 429, { ok: false, error: "Too many requests. Please slow down." });
    return;
  }

  let candidateId: string;
  try {
    const r = await requireCandidateProfile();
    candidateId = r.candidateId;
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: "Sign in required." });
      return;
    }
    throw err;
  }

  if (!checkRateLimit(`assistant-user:${candidateId}`, { limit: 20, windowMs: 60_000 })) {
    json(res, 429, { ok: false, error: "Too many messages. Please wait a moment." });
    return;
  }

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Invalid request.", fieldErrors: parsed.error.flatten().fieldErrors });
    return;
  }

  const abortController = new AbortController();
  req.on("close", () => abortController.abort());

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = (chunk: string) => {
    if (!res.writableEnded) res.write(chunk);
  };

  try {
    const events = chatTurn({
      candidateId,
      conversationId: parsed.data.conversationId ?? null,
      mode: parsed.data.mode,
      rawMessage: parsed.data.message,
      regenerate: parsed.data.regenerate ?? false,
      signal: abortController.signal,
    });
    for await (const ev of events) {
      if (ev.type === "delta") send(sse("delta", { text: ev.text }));
      else if (ev.type === "done") send(sse("done", ev));
    }
    send(sse("end", { ok: true }));
  } catch (err) {
    if (err instanceof AssistantServiceError) {
      const status = err.code === "RATE_LIMITED" ? 429 : 400;
      send(sse("error", { error: err.message, code: err.code, httpStatus: status }));
    } else {
      console.error("[assistant chat]", err);
      send(sse("error", { error: "The reply failed. Please try again." }));
    }
  } finally {
    res.end();
  }
});

// GET /api/assistant/status — is the active AI provider reachable?
assistantRouter.get("/status", async (req, res) => {
  if (!checkRateLimit(`assistant-status:${clientIp(req)}`, { limit: 30, windowMs: 60_000 })) {
    json(res, 429, { ok: false, error: "Too many requests." });
    return;
  }
  try {
    await requireCandidateProfile();
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: "Sign in required." });
      return;
    }
    throw err;
  }
  const ai = await checkAssistantStatus();
  json(res, 200, { ok: true, ai });
});
// DELETE /conversations/:conversationId — delete one of the candidate's own chats.
assistantRouter.delete("/conversations/:conversationId", async (req, res) => {
  let candidateId: string;
  try {
    const r = await requireCandidateProfile();
    candidateId = r.candidateId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    await deleteConversation(candidateId, req.params.conversationId);
    json(res, 200, { ok: true });
  } catch (err) {
    if (err instanceof AssistantServiceError) {
      json(res, errorStatus(err), { ok: false, error: err.message, code: err.code });
      return;
    }
    console.error("[api] delete conversation:", err);
    json(res, 500, { ok: false, error: "Could not delete the conversation." });
  }
});
