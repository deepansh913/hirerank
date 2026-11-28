// Google Gemini provider for the Career Copilot (optional, hosted).
//
// Enabled with GEMINI_API_KEY (free tier at https://aistudio.google.com) and
// an optional GEMINI_MODEL. Same contract as the Ollama provider: stream text
// deltas, return usage; throw on failure so the service can fall back
// honestly. NOTE: candidate context is sent to Google when this provider is
// active — the UI says so explicitly.

import { env } from "@/lib/env";
import type { ChatMessageInput } from "@/lib/types";

export const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";
const API_ROOT = "https://generativelanguage.googleapis.com/v1beta";

export function geminiConfigured(): boolean {
  return Boolean(env.geminiApiKey());
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export interface GeminiContent {
  role: "user" | "model";
  parts: { text: string }[];
}

/**
 * Convert the internal message format to Gemini's `contents` +
 * `systemInstruction` shape. System messages are merged into the system
 * instruction (Gemini has no system role inside contents).
 */
export function toGeminiContents(messages: ChatMessageInput[]): {
  systemInstruction: { parts: { text: string }[] } | null;
  contents: GeminiContent[];
} {
  let system: string | null = null;
  const contents: GeminiContent[] = [];
  for (const m of messages) {
    if (m.role === "system") {
      system = system ? `${system}\n${m.content}` : m.content;
      continue;
    }
    contents.push({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] });
  }
  return { systemInstruction: system ? { parts: [{ text: system }] } : null, contents };
}

/** Does the API key work? Never throws. */
export async function checkGeminiStatus(timeoutMs = 5000): Promise<boolean> {
  const key = env.geminiApiKey();
  if (!key) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${API_ROOT}/models`, {
      headers: { "x-goog-api-key": key },
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export interface StreamResult {
  text: string;
  promptTokens: number | null;
  completionTokens: number | null;
}

/**
 * Stream a chat completion from Gemini (SSE). Yields text deltas; the
 * generator's return value carries the full text + usage. Throws on
 * HTTP/network errors — callers catch and fall back.
 */
export async function* geminiChatStream(params: {
  messages: ChatMessageInput[];
  signal?: AbortSignal;
  timeoutMs?: number;
}): AsyncGenerator<string, StreamResult, void> {
  const key = env.geminiApiKey();
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const model = geminiModel();
  const { systemInstruction, contents } = toGeminiContents(params.messages);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs ?? 120_000);
  const onAbort = () => controller.abort();
  params.signal?.addEventListener("abort", onAbort);
  try {
    const res = await fetch(`${API_ROOT}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents,
        ...(systemInstruction ? { systemInstruction } : {}),
        generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
      }),
      signal: controller.signal,
    });
    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Gemini HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`);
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
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const chunk = JSON.parse(payload) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
            usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
          };
          const text = chunk.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
          if (text) {
            full += text;
            yield text;
          }
          if (chunk.usageMetadata) {
            promptTokens = chunk.usageMetadata.promptTokenCount ?? null;
            completionTokens = chunk.usageMetadata.candidatesTokenCount ?? null;
          }
        } catch {
          continue; // skip malformed SSE lines
        }
      }
    }
    return { text: full, promptTokens, completionTokens };
  } finally {
    clearTimeout(timer);
    params.signal?.removeEventListener("abort", onAbort);
  }
}