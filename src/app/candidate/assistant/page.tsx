import { requireCandidateProfile } from "@/lib/auth/guards";
import { listConversations, getConversation, AssistantServiceError } from "@/services/assistant/service";
import { checkAssistantStatus } from "@/services/assistant/provider";
import { AssistantChat } from "@/components/assistant/assistant-chat";
import type { AssistantStatus } from "@/lib/types";

export const metadata = { title: "Career Copilot" };
export const dynamic = "force-dynamic";

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const { candidateId } = await requireCandidateProfile();
  const { c } = await searchParams;

  const [conversations, aiStatus] = await Promise.all([
    listConversations(candidateId),
    // Provider-aware: reports Gemini OR Ollama OR not-configured.
    // (Must not use the Ollama-only probe here — it ignores GEMINI_API_KEY.)
    checkAssistantStatus(),
  ]);

  let active = null;
  if (c) {
    try {
      const conv = await getConversation(candidateId, c);
      active = {
        id: conv.id,
        title: conv.title,
        mode: conv.mode,
        messages: conv.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          provider: m.provider,
          createdAt: m.createdAt.toISOString(),
        })),
      };
    } catch (err) {
      if (err instanceof AssistantServiceError && err.code === "NOT_FOUND") {
        active = null; // unknown/other user's conversation → ignore
      } else {
        throw err;
      }
    }
  }

  return (
    <AssistantChat
      conversations={conversations.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      }))}
      active={active}
      aiStatus={aiStatus as AssistantStatus}
    />
  );
}
