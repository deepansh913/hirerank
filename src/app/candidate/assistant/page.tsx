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
    // Provider-aware AND quota-safe: key-only check on page load. The 1-token
    // model probe lives solely in /api/assistant/status (explicit diagnostic) —
    // probing here would burn free-tier quota on every page view.
    checkAssistantStatus({ probeModel: false }),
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
