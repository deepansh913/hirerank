// AI provider interface for the Career Copilot.
//
// The ONLY supported provider is a local Ollama instance (OLLAMA_BASE_URL +
// OLLAMA_MODEL). When it is not configured or unreachable, callers MUST fall
// back to deterministic rule-based guidance and say so honestly — the product
// never pretends to be an LLM when it is not.

import { env } from "@/lib/env";
import type { AssistantStatus, ChatMessageInput } from "@/lib/types";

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
    return { available: false, model: model ?? null, baseUrlHost: baseUrl ? baseUrlHost(baseUrl) : null, checkedAt };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { available: false, model, baseUrlHost: baseUrlHost(baseUrl), checkedAt };
    }
    const data = (await res.json()) as { models?: { name: string }[] };
    const available = Array.isArray(data.models) && data.models.some((m) => m.name === model || m.name.startsWith(`${model}:`));
    return { available, model, baseUrlHost: baseUrlHost(baseUrl), checkedAt };
  } catch {
    return { available: false, model, baseUrlHost: baseUrlHost(baseUrl), checkedAt };
  }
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
