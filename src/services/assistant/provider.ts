// AI provider interface for the Career Copilot.
//
// The ONLY supported provider is a local Ollama instance (OLLAMA_BASE_URL +
// OLLAMA_MODEL). When it is not configured or unreachable, callers MUST fall
// back to deterministic rule-based guidance and say so honestly — the product
// never pretends to be an LLM when it is not.

import { env } from "@/lib/env";
import type { AssistantStatus, ChatMessageInput } from "@/lib/types";
import { checkGeminiKey, checkGeminiModel, geminiChatStream, geminiConfigured, geminiModel } from "./providers/gemini";

export interface ProviderConfig {
  baseUrl: string | null;
  model: string | null;
}

export function getProviderConfig(): ProviderConfig {
  return { baseUrl: env.ollamaBaseUrl(), model: env.ollamaModel() };
}

export function providerConfigured(): boolean {
  const { baseUrl, model } = getProviderConfig();
  return Boolean(baseUrl && model);
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

/** Host only — never return the full URL (it may embed credentials). */
export function baseUrlHost(baseUrl: string): string {
  try {
    return new URL(baseUrl).host;
  } catch {
    return "invalid-url";
  }
}

/** Probe Ollama's /api/tags. Returns availability + model list (never throws). */
export async function checkOllamaStatus(timeoutMs = 3000): Promise<AssistantStatus> {
  const { baseUrl, model } = getProviderConfig();
  const checkedAt = new Date().toISOString();
  if (!baseUrl || !model) {
    return { available: false, configured: false, reason: "not-configured", provider: "OLLAMA", model: model ?? null, baseUrlHost: baseUrl ? baseUrlHost(baseUrl) : null, checkedAt };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { available: false, configured: true, reason: "unreachable", provider: "OLLAMA", model, baseUrlHost: baseUrlHost(baseUrl), checkedAt };
    }
    const data = (await res.json()) as { models?: { name: string }[] };
    const available = Array.isArray(data.models) && data.models.some((m) => m.name === model || m.name.startsWith(`${model}:`));
    return { available, configured: true, reason: available ? "ok" : "unreachable", provider: "OLLAMA", model, baseUrlHost: baseUrlHost(baseUrl), checkedAt };
  } catch {
    return { available: false, configured: true, reason: "unreachable", provider: "OLLAMA", model, baseUrlHost: baseUrlHost(baseUrl), checkedAt };
  }
}

// ── Active provider selection ───────────────────────────────────────────
// Gemini (hosted) wins when GEMINI_API_KEY is set; otherwise local Ollama.
// Neither → the service uses its honest rule-based fallback.

export type ActiveProvider =
  | { kind: "GEMINI"; model: string }
  | { kind: "OLLAMA"; model: string; baseUrl: string }
  | null;

export function getActiveProvider(): ActiveProvider {
  if (geminiConfigured()) return { kind: "GEMINI", model: geminiModel() };
  const { baseUrl, model } = getProviderConfig();
  if (baseUrl && model) return { kind: "OLLAMA", model, baseUrl };
  return null;
}

/**
 * Availability of whichever provider is active (never throws).
 * `probeModel: false` skips the 1-token model probe — use it for public,
 * unauthenticated callers (e.g. /api/health) so quota can't be burned.
 *
 * Results are cached briefly: the check costs a network round-trip (Google /
 * localhost) and page loads must not pay it every time. Success is cached
 * longer than failure so a recovered provider shows up quickly.
 */
const STATUS_TTL_OK_MS = 60_000;
const STATUS_TTL_FAIL_MS = 15_000;
const statusCache = new Map<string, { value: AssistantStatus; expires: number }>();

export async function checkAssistantStatus(options: { probeModel?: boolean } = {}): Promise<AssistantStatus> {
  const probeModel = options.probeModel ?? true;
  const active = getActiveProvider();
  const cacheKey = `${active?.kind ?? "none"}:${active?.model ?? ""}:${probeModel}`;
  const now = Date.now();
  const hit = statusCache.get(cacheKey);
  if (hit && hit.expires > now) return hit.value;

  const result = await computeAssistantStatus(active, probeModel);
  const ttl = result.available ? STATUS_TTL_OK_MS : STATUS_TTL_FAIL_MS;
  statusCache.set(cacheKey, { value: result, expires: now + ttl });
  return result;
}

async function computeAssistantStatus(active: ActiveProvider, probeModel: boolean): Promise<AssistantStatus> {
  const checkedAt = new Date().toISOString();
  if (!active) {
    return { available: false, configured: false, reason: "not-configured", provider: null, model: null, baseUrlHost: null, checkedAt };
  }
  if (active.kind === "GEMINI") {
    const keyCheck = await checkGeminiKey();
    if (!keyCheck.ok) {
      // no-key can't happen here (a key exists), but map defensively anyway.
      const reason: AssistantStatus["reason"] = keyCheck.reason === "no-key" ? "not-configured" : "unreachable";
      return { available: false, configured: keyCheck.reason !== "no-key", reason, provider: "GEMINI", model: active.model, baseUrlHost: "generativelanguage.googleapis.com", checkedAt };
    }
    if (!probeModel) {
      return { available: true, configured: true, reason: "ok", provider: "GEMINI", model: active.model, baseUrlHost: "generativelanguage.googleapis.com", checkedAt };
    }
    const modelCheck = await checkGeminiModel(active.model);
    // Transient failures (quota / overload / network) must NOT flip the UI to
    // "offline" — the key and model are fine, we just couldn't probe right now.
    // The chat attempt itself will reveal any real problem and fall back honestly.
    const transient = modelCheck.reason === "quota" || modelCheck.reason === "overloaded" || modelCheck.reason === "network";
    const reason: AssistantStatus["reason"] =
      modelCheck.reason === "ok"
        ? "ok"
        : modelCheck.reason === "model-unavailable"
          ? "model-unavailable"
          : modelCheck.reason === "quota"
            ? "quota"
            : modelCheck.reason === "overloaded"
              ? "overloaded"
              : "unreachable"; // no-key | key-rejected | network
    return {
      available: modelCheck.ok || transient,
      configured: true,
      reason,
      provider: "GEMINI",
      model: active.model,
      baseUrlHost: "generativelanguage.googleapis.com",
      checkedAt,
    };
  }
  const ollama = await checkOllamaStatus(3000);
  return {
    ...ollama,
    configured: true,
    reason: ollama.available ? "ok" : "unreachable",
  };
}

/** Stream from the active provider. Throws when none is configured. */
export async function* streamFromActiveProvider(params: {
  messages: ChatMessageInput[];
  signal?: AbortSignal;
}): AsyncGenerator<string, StreamResult, void> {
  const active = getActiveProvider();
  if (!active) throw new Error("No AI provider configured");
  if (active.kind === "GEMINI") {
    return yield* geminiChatStream({ messages: params.messages, signal: params.signal });
  }
  return yield* ollamaChatStream({
    baseUrl: active.baseUrl,
    model: active.model,
    messages: params.messages,
    signal: params.signal,
  });
}

export interface StreamChatParams {
  baseUrl: string;
  model: string;
  messages: ChatMessageInput[];
  signal?: AbortSignal;
  timeoutMs?: number;
}

interface OllamaChunk {
  message?: { role?: string; content?: string };
  done?: boolean;
  done_reason?: string;
  prompt_eval_count?: number;
  eval_count?: number;
}

export interface StreamResult {
  text: string;
  promptTokens: number | null;
  completionTokens: number | null;
}

/**
 * Stream a chat completion from Ollama (NDJSON). Yields text deltas.
 * Throws on HTTP/network errors — callers catch and fall back.
 */
export async function* ollamaChatStream(params: StreamChatParams): AsyncGenerator<string, StreamResult, void> {
  const { baseUrl, model, messages, signal, timeoutMs = 120_000 } = params;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        options: { temperature: 0.4, num_predict: 1024 },
      }),
      signal: controller.signal,
    });
    if (!res.ok || !res.body) {
      throw new Error(`Ollama HTTP ${res.status}`);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    let promptTokens: number | null = null;
    let completionTokens: number | null = null;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line) continue;
        let chunk: OllamaChunk;
        try {
          chunk = JSON.parse(line) as OllamaChunk;
        } catch {
          continue; // skip malformed lines
        }
        const delta = chunk.message?.content ?? "";
        if (delta) {
          full += delta;
          yield delta;
        }
        if (chunk.done) {
          promptTokens = chunk.prompt_eval_count ?? null;
          completionTokens = chunk.eval_count ?? null;
        }
      }
    }
    return { text: full, promptTokens, completionTokens };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
