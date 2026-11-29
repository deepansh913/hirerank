// Unit tests for the Gemini provider + active-provider selection.
// No network calls: configuration, message conversion and selection logic only.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  DEFAULT_GEMINI_MODEL,
  geminiConfigured,
  geminiModel,
  toGeminiContents,
  checkGeminiKey,
  checkGeminiModel,
  geminiChatStream,
} from "@/services/assistant/providers/gemini";
import { getActiveProvider, checkAssistantStatus, streamFromActiveProvider } from "@/services/assistant/provider";

const ENV_KEYS = ["GEMINI_API_KEY", "GEMINI_MODEL", "OLLAMA_BASE_URL", "OLLAMA_MODEL"] as const;

beforeEach(() => {
  for (const k of ENV_KEYS) delete process.env[k];
});

afterEach(() => {
  for (const k of ENV_KEYS) delete process.env[k];
});

describe("gemini configuration", () => {
  it("is not configured without GEMINI_API_KEY", () => {
    expect(geminiConfigured()).toBe(false);
  });

  it("is configured when GEMINI_API_KEY is set", () => {
    process.env.GEMINI_API_KEY = "test-key";
    expect(geminiConfigured()).toBe(true);
  });

  it("defaults the model and honors GEMINI_MODEL", () => {
    expect(geminiModel()).toBe(DEFAULT_GEMINI_MODEL);
    process.env.GEMINI_MODEL = "gemini-1.5-pro";
    expect(geminiModel()).toBe("gemini-1.5-pro");
  });

  it("reports no-key when unset and a failure shape when set", async () => {
    expect(await checkGeminiKey(200)).toEqual({ ok: false, reason: "no-key" });
    process.env.GEMINI_API_KEY = "fake-key";
    const check = await checkGeminiKey(3000);
    expect(check.ok).toBe(false);
    // A fake key is rejected (401/403) or the request fails outright.
    expect(["key-rejected", "network"]).toContain(check.reason);
  });

  it("checkGeminiModel short-circuits to no-key without a key", async () => {
    expect(await checkGeminiModel("gemini-flash-lite-latest", 200)).toEqual({ ok: false, reason: "no-key" });
  });

  it("uses a -latest alias by default so retired models don't break it", () => {
    expect(DEFAULT_GEMINI_MODEL).toMatch(/-latest$/);
  });
});

describe("message conversion", () => {
  it("maps system messages into systemInstruction and assistant → model", () => {
    const { systemInstruction, contents } = toGeminiContents([
      { role: "system", content: "You are HireRank." },
      { role: "user", content: "Hi" },
      { role: "assistant", content: "Hello!" },
      { role: "user", content: "Help" },
    ]);
    expect(systemInstruction?.parts[0].text).toBe("You are HireRank.");
    expect(contents).toEqual([
      { role: "user", parts: [{ text: "Hi" }] },
      { role: "model", parts: [{ text: "Hello!" }] },
      { role: "user", parts: [{ text: "Help" }] },
    ]);
  });

  it("merges multiple system messages", () => {
    const { systemInstruction } = toGeminiContents([
      { role: "system", content: "A" },
      { role: "system", content: "B" },
    ]);
    expect(systemInstruction?.parts[0].text).toBe("A\nB");
  });

  it("returns null systemInstruction when there is no system message", () => {
    const { systemInstruction } = toGeminiContents([{ role: "user", content: "Hi" }]);
    expect(systemInstruction).toBeNull();
  });
});

describe("streaming guard", () => {
  it("throws when no key is configured", async () => {
    const gen = geminiChatStream({ messages: [{ role: "user", content: "hi" }] });
    await expect(gen.next()).rejects.toThrow(/GEMINI_API_KEY/);
  });
});

describe("active provider selection", () => {
  it("returns null when nothing is configured", () => {
    expect(getActiveProvider()).toBeNull();
  });

  it("prefers Gemini when a key is set", () => {
    process.env.GEMINI_API_KEY = "k";
    process.env.OLLAMA_BASE_URL = "http://localhost:11434";
    process.env.OLLAMA_MODEL = "llama3.2";
    expect(getActiveProvider()).toEqual({ kind: "GEMINI", model: DEFAULT_GEMINI_MODEL });
  });

  it("falls back to Ollama when only Ollama is configured", () => {
    process.env.OLLAMA_BASE_URL = "http://localhost:11434";
    process.env.OLLAMA_MODEL = "llama3.2";
    expect(getActiveProvider()).toEqual({ kind: "OLLAMA", model: "llama3.2", baseUrl: "http://localhost:11434" });
  });

  it("reports offline with provider null when nothing is configured", async () => {
    const status = await checkAssistantStatus();
    expect(status.available).toBe(false);
    expect(status.provider).toBeNull();
  });

  it("reports the Gemini provider when a key is set", async () => {
    process.env.GEMINI_API_KEY = "k";
    const status = await checkAssistantStatus(200);
    expect(status.provider).toBe("GEMINI");
    expect(status.available).toBe(false); // key is fake → unreachable
    expect(status.baseUrlHost).toBe("generativelanguage.googleapis.com");
  });

  it("streamFromActiveProvider throws when nothing is configured", async () => {
    const gen = streamFromActiveProvider({ messages: [{ role: "user", content: "hi" }] });
    await expect(gen.next()).rejects.toThrow(/No AI provider configured/);
  });
});