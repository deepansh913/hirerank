"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import remarkGfm from "remark-gfm";
import {
  Sparkles, Plus, Send, Square, RefreshCw, Copy, Check, Trash2, Bot, User, WifiOff, Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MODE_ORDER, MODE_PROMPTS } from "@/services/assistant/prompts";
import { deleteConversationAction } from "@/actions/assistant";
import type { AssistantStatus, ChatMode } from "@/lib/types";

type ConversationSummary = {
  id: string;
  title: string;
  mode: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage: string | null;
  lastMessageRole: string | null;
};

type ChatMsg = { id: string; role: string; content: string; provider: string | null; createdAt: string };
type ActiveConversation = { id: string; title: string; mode: string; messages: ChatMsg[] } | null;

// react-markdown is ~40 kB of client JS — load it lazily so the chat shell
// paints instantly and the renderer arrives only when messages are shown.
// (remark-gfm stays static: it is tiny and must be a real plugin object.)
const ReactMarkdown = dynamic(() => import("react-markdown").then((m) => m.default), {
  loading: () => <span className="text-xs text-muted-foreground">…</span>,
});

function groupLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.floor((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return "This week";
  return "Earlier";
}

export function AssistantChat({
  conversations,
  active,
  aiStatus,
}: {
  conversations: ConversationSummary[];
  active: ActiveConversation;
  aiStatus: AssistantStatus;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeId = active?.id ?? searchParams.get("c") ?? null;

  const [mode, setMode] = React.useState<ChatMode>((active?.mode as ChatMode) ?? "MENTOR");
  const [input, setInput] = React.useState("");
  const [streaming, setStreaming] = React.useState(false);
  const [streamText, setStreamText] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const activeConv = active;
  const messages: ChatMsg[] = activeConv?.messages ?? [];
  const effectiveMode: ChatMode = (activeConv?.mode as ChatMode) ?? mode;

  // Keep the view pinned to the latest content while streaming.
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, streamText]);

  async function send(text: string, opts: { regenerate?: boolean } = {}) {
    const msg = text.trim();
    if (!msg || streaming) return;
    setInput("");
    setStreaming(true);
    setStreamText("");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId,
          mode: effectiveMode,
          message: msg,
          regenerate: opts.regenerate ?? false,
        }),
        signal: controller.signal,
      });
      if (res.status === 401) {
        toast.error("Please sign in again.");
        return;
      }
      if (res.status === 429) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(data?.error ?? "Rate limit reached. Please wait a moment.");
        return;
      }
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(data?.error ?? "The reply failed. Please try again.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let conversationId = activeId;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n\n")) >= 0) {
          const rawEvent = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          const eventLine = rawEvent.split("\n").find((l) => l.startsWith("event: "));
          const dataLine = rawEvent.split("\n").find((l) => l.startsWith("data: "));
          if (!eventLine || !dataLine) continue;
          const event = eventLine.slice(7).trim();
          let data: Record<string, unknown>;
          try {
            data = JSON.parse(dataLine.slice(6));
          } catch {
            continue;
          }
          if (event === "delta") {
            setStreamText((s) => s + (data.text as string));
          } else if (event === "done") {
            conversationId = (data.conversationId as string) ?? conversationId;
          } else if (event === "error") {
            toast.error((data.error as string) ?? "The reply failed.");
          }
        }
      }
      if (conversationId && conversationId !== activeId) {
        router.push(`/candidate/assistant?c=${conversationId}`);
      }
      router.refresh();
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        toast.error("Network error while streaming the reply.");
      }
      router.refresh(); // Stop keeps the partial reply server-side
    } finally {
      setStreaming(false);
      setStreamText("");
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
  }

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast.error("Copy failed.");
    }
  }

  async function removeConversation(id: string) {
    const res = await deleteConversationAction(id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Conversation deleted.");
    if (id === activeId) router.push("/candidate/assistant");
    router.refresh();
  }

  const grouped = React.useMemo(() => {
    const groups = new Map<string, ConversationSummary[]>();
    for (const c of conversations) {
      const label = groupLabel(c.updatedAt);
      const arr = groups.get(label) ?? [];
      arr.push(c);
      groups.set(label, arr);
    }
    return ["Today", "Yesterday", "This week", "Earlier"].filter((g) => groups.has(g)).map((g) => ({ label: g, items: groups.get(g)! }));
  }, [conversations]);

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "USER")?.content ?? "";

  return (
    <div className="-m-4 lg:-m-6 flex h-[calc(100vh-3.5rem)] flex-col lg:h-[calc(100vh-3.5rem)]">
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
          <div className="border-b border-border p-3">
            <div className="mb-2 flex items-center gap-2">
              {aiStatus.available && (aiStatus.reason === "quota" || aiStatus.reason === "overloaded") ? (
                <Badge variant="warning" className="gap-1" title="The provider is rate-limited right now; a message may fall back to rule-based guidance until it recovers.">
                  <Wifi className="size-3" /> AI online · {aiStatus.provider === "GEMINI" ? "Gemini" : "Ollama"} ({aiStatus.reason === "quota" ? "rate-limited" : "overloaded"})
                </Badge>
              ) : aiStatus.available ? (
                <Badge variant="success" className="gap-1">
                  <Wifi className="size-3" /> AI online · {aiStatus.provider === "GEMINI" ? `Gemini (${aiStatus.model ?? "gemini"})` : `${aiStatus.model ?? "Ollama"} (local)`}
                </Badge>
              ) : aiStatus.configured ? (
                <Badge variant="destructive" className="gap-1" title="A provider is configured but did not answer — check the API key / server.">
                  <WifiOff className="size-3" /> AI error —{" "}
                  {aiStatus.reason === "model-unavailable"
                    ? `model ${aiStatus.model ?? ""} unavailable (retired?) — set GEMINI_MODEL`
                    : aiStatus.provider === "GEMINI"
                      ? "Gemini key rejected or unreachable"
                      : "Ollama unreachable"}
                </Badge>
              ) : (
                <Badge variant="warning" className="gap-1"><WifiOff className="size-3" /> AI offline — not configured</Badge>
              )}
            </div>
            <Button className="w-full" size="sm" onClick={() => router.push("/candidate/assistant")}>
              <Plus className="size-4" /> New chat
            </Button>
          </div>
          <div className="nice-scroll flex-1 overflow-y-auto p-2">
            {grouped.length === 0 && (
              <p className="px-2 py-4 text-xs text-muted-foreground">No conversations yet. Start one — pick a mode and ask anything about your career.</p>
            )}
            {grouped.map((g) => (
              <div key={g.label} className="mb-2">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{g.label}</p>
                {g.items.map((c) => (
                  <div
                    key={c.id}
                    className={cn(
                      "group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
                      c.id === activeId && "bg-accent",
                    )}
                  >
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left"
                      onClick={() => router.push(`/candidate/assistant?c=${c.id}`)}
                      title={c.title}
                    >
                      <span className="block truncate">{c.title}</span>
                      <span className="block text-[10px] text-muted-foreground">
                        {MODE_PROMPTS[c.mode as ChatMode]?.label ?? c.mode} · {c.messageCount} msg
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete conversation"
                      className="rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                      onClick={() => void removeConversation(c.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="border-t border-border p-3 text-[10px] leading-relaxed text-muted-foreground">
            {aiStatus.available && aiStatus.provider === "GEMINI"
              ? `Replies are generated by Google ${aiStatus.model ?? "Gemini"}. Your context is sent to Google for processing.`
              : aiStatus.available
                ? `Replies are generated locally by ${aiStatus.model ?? "Ollama"} (${aiStatus.baseUrlHost ?? "localhost"}). Your data stays on this server.`
                : aiStatus.configured
                  ? `A provider is configured (${aiStatus.provider === "GEMINI" ? "Gemini" : "Ollama"}) but it did not answer — check the API key or server. Replies are honest rule-based guidance until it does.`
                  : "No AI provider configured (set GEMINI_API_KEY, or OLLAMA_BASE_URL + OLLAMA_MODEL). Replies are honest rule-based guidance, clearly labelled — never fake AI."}
          </div>
        </aside>

        {/* Main panel */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mode bar */}
          <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card/60 px-3 py-2">
            <Sparkles className="mr-1 size-4 text-primary" />
            {MODE_ORDER.map((m) => (
              <button
                key={m}
                type="button"
                disabled={Boolean(activeConv)}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  effectiveMode === m
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
                title={MODE_PROMPTS[m].description}
              >
                {MODE_PROMPTS[m].label}
              </button>
            ))}
            <span className="ml-auto hidden text-xs text-muted-foreground sm:block">
              {MODE_PROMPTS[effectiveMode].description}
            </span>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="nice-scroll flex-1 overflow-y-auto px-4 py-4">
            <div className="mx-auto max-w-3xl space-y-4">
              {messages.length === 0 && !streaming && (
                <div className="rounded-lg border border-dashed border-border p-6 text-center">
                  <Bot className="mx-auto mb-2 size-8 text-primary" />
                  <h2 className="font-display text-2xl">HireRank Career Copilot</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                    Six specialist modes, grounded in <em>your</em> profile, applications and roadmaps — never anyone else&apos;s data.
                    {aiStatus.available
                      ? aiStatus.provider === "GEMINI"
                        ? ` AI is online (Google ${aiStatus.model ?? "Gemini"} — your context is sent to Google).`
                        : " AI is online (local Ollama)."
                      : " AI is currently offline, so replies are honest rule-based guidance."}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {MODE_PROMPTS[effectiveMode].suggested.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void send(s)}
                        className="rounded-full border border-border bg-surface-1 px-3 py-1.5 text-xs hover:border-primary/60 hover:text-primary"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <div key={m.id} className={cn("flex gap-3", m.role === "USER" ? "justify-end" : "justify-start")}>
                  {m.role !== "USER" && (
                    <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                      <Bot className="size-4" />
                    </span>
                  )}
                  <div className={cn("max-w-[85%] rounded-lg border px-3 py-2 text-sm", m.role === "USER" ? "border-primary/40 bg-primary/10" : "border-border bg-card")}>
                    {m.role === "ASSISTANT" && m.provider === "FALLBACK" && (
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-amber-500">Rule-based · AI offline</p>
                    )}
                    {m.role === "ASSISTANT" ? (
                      <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    )}
                    {m.role === "ASSISTANT" && (
                      <div className="mt-1.5 flex gap-1 border-t border-border pt-1.5">
                        <button type="button" onClick={() => void copy(m.content, m.id)} className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground" title="Copy">
                          {copiedId === m.id ? <Check className="size-3.5 text-sage" /> : <Copy className="size-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void send(lastUserMessage, { regenerate: true })}
                          disabled={streaming || !lastUserMessage}
                          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
                          title="Regenerate reply"
                        >
                          <RefreshCw className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  {m.role === "USER" && (
                    <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                      <User className="size-4" />
                    </span>
                  )}
                </div>
              ))}

              {streaming && (
                <div className="flex gap-3">
                  <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                    <Bot className="size-4" />
                  </span>
                  <div className="max-w-[85%] rounded-lg border border-border bg-card px-3 py-2 text-sm">
                    {streamText ? (
                      <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamText}</ReactMarkdown>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <span className="animate-pulse-dot">●</span> thinking…
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Composer */}
          <div className="border-t border-border bg-card/60 p-3">
            <div className="mx-auto flex max-w-3xl items-end gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder={`Ask the ${MODE_PROMPTS[effectiveMode].label}… (Enter to send, Shift+Enter for a new line)`}
                className="min-h-11 max-h-40 flex-1 resize-none"
                maxLength={4000}
                aria-label="Message the Career Copilot"
              />
              {streaming ? (
                <Button type="button" variant="destructive" onClick={stop} aria-label="Stop generating">
                  <Square className="size-4" /> Stop
                </Button>
              ) : (
                <Button type="button" onClick={() => void send(input)} disabled={!input.trim()} aria-label="Send message">
                  <Send className="size-4" /> Send
                </Button>
              )}
            </div>
            <p className="mx-auto mt-1 max-w-3xl text-[10px] text-muted-foreground">
              Context is limited to your own data. Scores and advice are decision support — a human always makes the final call.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
