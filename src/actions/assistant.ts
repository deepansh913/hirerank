"use server";

import { revalidatePath } from "next/cache";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { AssistantServiceError, deleteConversation } from "@/services/assistant/service";

export async function deleteConversationAction(conversationId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { candidateId } = await requireCandidateProfile();
    await deleteConversation(candidateId, conversationId);
    revalidatePath("/candidate/assistant");
    return { ok: true };
  } catch (err) {
    if (err instanceof AssistantServiceError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: "Sign in required." };
    console.error("[assistant action]", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
