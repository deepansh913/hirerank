// Career Copilot service — conversations, messages, chat turns, usage logs.
//
// Every operation is scoped to the signed-in candidate (candidateId).
// Cross-user access throws NOT_FOUND. When Ollama is unavailable the service
// returns an honest, clearly-labelled rule-based fallback — it never pretends
// the fallback is an LLM.

import { prisma } from "@/lib/db/prisma";
import type { ChatMessageInput, ChatMode } from "@/lib/types";
import { CHAT_MODES } from "@/lib/types";
import { buildCandidateContext } from "./context";
import { MODE_PROMPTS, autoTitle, sanitizeUserMessage } from "./prompts";
import { checkAssistantStatus, streamFromActiveProvider } from "./provider";

export class AssistantServiceError extends Error {
  code: "NOT_FOUND" | "FORBIDDEN" | "VALIDATION" | "RATE_LIMITED";
  constructor(code: AssistantServiceError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export const MAX_MESSAGES_PER_TURN = 20; // rolling history window
export const DAILY_CHAT_CAP = 100; // AI turns per candidate per day

// ── Conversations ───────────────────────────────────────────────────────

export async function listConversations(candidateId: string) {
  const convs = await prisma.chatConversation.findMany({
    where: { candidateId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { messages: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { content: true, role: true, createdAt: true } },
    },
  });
  return convs.map((c) => ({
    id: c.id,
    title: c.title,
    mode: c.mode,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    messageCount: c._count.messages,
    lastMessage: c.messages[0]?.content ?? null,
    lastMessageRole: c.messages[0]?.role ?? null,
  }));
}

export async function getConversation(candidateId: string, conversationId: string) {
  const conv = await prisma.chatConversation.findFirst({
    where: { id: conversationId, candidateId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!conv) throw new AssistantServiceError("NOT_FOUND", "Conversation not found.");
  return conv;
}

export async function createConversation(candidateId: string, mode: string) {
  if (!CHAT_MODES.includes(mode as ChatMode)) {
    throw new AssistantServiceError("VALIDATION", `Invalid mode: ${mode}`);
  }
  return prisma.chatConversation.create({
    data: { candidateId, mode: mode as ChatMode, title: "New conversation" },
  });
}

export async function deleteConversation(candidateId: string, conversationId: string) {
  const conv = await prisma.chatConversation.findFirst({ where: { id: conversationId, candidateId } });
  if (!conv) throw new AssistantServiceError("NOT_FOUND", "Conversation not found.");
  await prisma.chatConversation.delete({ where: { id: conversationId } }); // messages cascade
  return { ok: true };
}

// ── Usage / rate caps ───────────────────────────────────────────────────

export async function dailyUsageCount(candidateId: string): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  return prisma.aIUsageLog.count({
    where: { candidateId, feature: "CHAT", createdAt: { gte: startOfDay } },
  });
}

export async function assertWithinDailyCap(candidateId: string) {
  const used = await dailyUsageCount(candidateId);
  if (used >= DAILY_CHAT_CAP) {
    throw new AssistantServiceError(
      "RATE_LIMITED",
      `Daily limit of ${DAILY_CHAT_CAP} AI messages reached. Rule-based guidance is still available — or try again tomorrow.`,
    );
  }
  return used;
}

// ── Chat turn ───────────────────────────────────────────────────────────

export type ChatTurnEvent =
  | { type: "delta"; text: string }
  | { type: "done"; messageId: string; conversationId: string; provider: "GEMINI" | "OLLAMA" | "FALLBACK"; model: string | null; usage: { promptTokens: number | null; completionTokens: number | null } };

export interface ChatTurnParams {
  candidateId: string;
  conversationId?: string | null;
  mode: string;
  rawMessage: string;
  regenerate?: boolean;
  signal?: AbortSignal;
}

interface TurnOutcome {
  full: string;
  provider: "GEMINI" | "OLLAMA" | "FALLBACK";
  model: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  logStatus: "OK" | "FALLBACK" | "ERROR";
}

/**
 * Run one chat turn. Returns an async generator of events; the user message is
 * persisted immediately, the assistant reply is persisted when the stream
 * finishes (or partially when aborted). Falls back honestly when offline.
 */
export async function* chatTurn(params: ChatTurnParams): AsyncGenerator<ChatTurnEvent, void, void> {
  const { candidateId, conversationId, mode, rawMessage, regenerate, signal } = params;

  if (!CHAT_MODES.includes(mode as ChatMode)) {
    throw new AssistantServiceError("VALIDATION", `Invalid mode: ${mode}`);
  }
  const message = sanitizeUserMessage(rawMessage);
  if (!message) throw new AssistantServiceError("VALIDATION", "Message is empty.");
  await assertWithinDailyCap(candidateId);

  // Resolve or create the conversation (ownership enforced).
  let conv;
  if (conversationId) {
    conv = await getConversation(candidateId, conversationId);
  } else {
    conv = await createConversation(candidateId, mode);
  }

  // Regenerate: drop the last assistant message; the user prompt stays.
  if (regenerate) {
    const lastAssistant = await prisma.chatMessage.findFirst({
      where: { conversationId: conv.id, role: "ASSISTANT" },
      orderBy: { createdAt: "desc" },
    });
    if (lastAssistant) await prisma.chatMessage.delete({ where: { id: lastAssistant.id } });
  }

  // Persist the user message; auto-title on the first one.
  await prisma.chatMessage.create({
    data: { conversationId: conv.id, role: "USER", content: message, mode },
  });
  const userCount = await prisma.chatMessage.count({ where: { conversationId: conv.id, role: "USER" } });
  if (userCount === 1) {
    await prisma.chatConversation.update({ where: { id: conv.id }, data: { title: autoTitle(message) } });
  }

  // Build the model input: system prompt + scoped own-data context + rolling history.
  const context = await buildCandidateContext(candidateId);
  const history = await prisma.chatMessage.findMany({
    where: { conversationId: conv.id },
    orderBy: { createdAt: "asc" },
    take: MAX_MESSAGES_PER_TURN,
  });
  const modelMessages: ChatMessageInput[] = [
    { role: "system", content: `${MODE_PROMPTS[mode as ChatMode].system}\n\n${context}` },
    ...history
      .filter((m) => m.role === "USER" || m.role === "ASSISTANT")
      .map((m) => ({ role: m.role.toLowerCase() as "user" | "assistant", content: m.content.slice(0, 4000) })),
  ];

  const startedAt = Date.now();
  // Key-only check (no model probe): the probe costs quota and must never gate
  // a chat turn. If the provider is configured we attempt the real stream and
  // fall back honestly on failure.
  const status = await checkAssistantStatus({ probeModel: false });

  // ── Try the real AI path (Gemini or local Ollama) ─────────────────────
  let outcome: TurnOutcome | null = null;
  if (status.available) {
    let full = "";
    let promptTokens: number | null = null;
    let completionTokens: number | null = null;
    let failed = false;
    try {
      const stream = streamFromActiveProvider({ messages: modelMessages, signal });
      let step = await stream.next();
      while (!step.done) {
        const delta = step.value;
        full += delta;
        yield { type: "delta", text: delta };
        step = await stream.next();
      }
      // step.done === true → step.value is the StreamResult with usage
      promptTokens = step.value.promptTokens;
      completionTokens = step.value.completionTokens;
    } catch {
      failed = true;
    }
    const aborted = signal?.aborted === true;
    if (!failed || full.length > 0 || aborted) {
      outcome = {
        full: full || (aborted ? "_Reply stopped by user._" : "_The AI connection dropped before a reply was completed._"),
        provider: status.provider === "GEMINI" ? "GEMINI" : "OLLAMA",
        model: status.model,
        promptTokens,
        completionTokens,
        logStatus: failed && !aborted ? "ERROR" : "OK",
      };
    }
    // else: hard failure with no output → fall through to the honest fallback
  }

  // ── Honest offline fallback (never pretends to be AI) ─────────────────
  if (!outcome) {
    const fallback = buildFallbackReply(mode as ChatMode, message, context);
    outcome = {
      full: fallback,
      provider: "FALLBACK",
      model: null,
      promptTokens: null,
      completionTokens: null,
      logStatus: "FALLBACK",
    };
    yield { type: "delta", text: fallback };
  }

  const assistantMsg = await prisma.chatMessage.create({
    data: {
      conversationId: conv.id,
      role: "ASSISTANT",
      content: outcome.full,
      mode,
      provider: outcome.provider,
      promptTokens: outcome.promptTokens,
      completionTokens: outcome.completionTokens,
    },
  });
  await prisma.aIUsageLog.create({
    data: {
      candidateId,
      feature: "CHAT",
      mode,
      model: outcome.model,
      provider: outcome.provider,
      promptTokens: outcome.promptTokens,
      completionTokens: outcome.completionTokens,
      status: outcome.logStatus,
      latencyMs: Date.now() - startedAt,
    },
  });
  await prisma.chatConversation.update({ where: { id: conv.id }, data: { updatedAt: new Date() } });
  yield {
    type: "done",
    messageId: assistantMsg.id,
    conversationId: conv.id,
    provider: outcome.provider,
    model: outcome.model,
    usage: { promptTokens: outcome.promptTokens, completionTokens: outcome.completionTokens },
  };
}

/**
 * Deterministic, clearly-labelled offline guidance. This is NOT an LLM reply
 * and is always introduced as such.
 */
export function buildFallbackReply(mode: ChatMode, message: string, context: string): string {
  const prompt = MODE_PROMPTS[mode];
  const contextSummary = context.length > 600 ? `${context.slice(0, 600)}…` : context;
  return [
    `> ⚠️ **AI is offline right now** — no AI provider answered (set \`GEMINI_API_KEY\`, or \`OLLAMA_BASE_URL\` + \`OLLAMA_MODEL\`, to enable one).`,
    `> This is **rule-based guidance**, not an AI reply. Your message was saved to this conversation.`,
    ``,
    `**Mode:** ${prompt.label} — ${prompt.description}`,
    ``,
    `**Your question:** ${message.slice(0, 300)}${message.length > 300 ? "…" : ""}`,
    ``,
    `**What I can tell you from your own data (offline):**`,
    contextSummary,
    ``,
    `**Suggested next steps:**`,
    ...prompt.suggested.map((s) => `- ${s}`),
    ``,
    `Ask one of these (or anything else) — when the AI connection is back, replies will be generated by the local model.`,
  ].join("\n");
}
