import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { checkRateLimit, clientKey } from "@/lib/security/rate-limit";
import { AssistantServiceError, chatTurn } from "@/services/assistant/service";
import { CHAT_MODES } from "@/lib/types";
import { MAX_USER_MESSAGE_LENGTH } from "@/services/assistant/prompts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  conversationId: z.string().cuid().optional().nullable(),
  mode: z.enum(CHAT_MODES),
  message: z.string().min(1).max(MAX_USER_MESSAGE_LENGTH + 100), // hard cap enforced after sanitising too
  regenerate: z.boolean().optional(),
});

function sse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

// POST /api/assistant/chat — streaming SSE chat turn.
// Rate limits: 30/min per IP + 20/min per user + daily cap (enforced in service).
export async function POST(request: Request) {
  if (!checkRateLimit(clientKey(request, "assistant-chat"), { limit: 30, windowMs: 60_000 })) {
    return NextResponse.json({ ok: false, error: "Too many requests. Please slow down." }, { status: 429 });
  }

  let candidateId: string;
  try {
    const res = await requireCandidateProfile();
    candidateId = res.candidateId;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
    }
    throw err;
  }

  if (!checkRateLimit(`assistant-user:${candidateId}`, { limit: 20, windowMs: 60_000 })) {
    return NextResponse.json({ ok: false, error: "Too many messages. Please wait a moment." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Expected JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid request.", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const abortController = new AbortController();
  request.signal.addEventListener("abort", () => abortController.abort());

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (chunk: string) => controller.enqueue(encoder.encode(chunk));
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
        controller.close();
      }
    },
    cancel() {
      abortController.abort(); // client pressed Stop → keep partial reply
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
