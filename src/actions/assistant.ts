"use server";

import { revalidatePath } from "next/cache";
import { apiDelete } from "@/lib/api-client";

/**
 * Assistant mutations. These used to call `src/services/assistant/**` directly;
 * they now call the Render API, which runs the same service code. The exported
 * signatures are unchanged, so every component that imports them keeps working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

export async function deleteConversationAction(conversationId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const result = await apiDelete<{ ok: true } | { ok: false; error: string }>(
    `/api/assistant/conversations/${conversationId}`,
  );
  if (result.ok) revalidatePath("/candidate/assistant");
  return result;
}
