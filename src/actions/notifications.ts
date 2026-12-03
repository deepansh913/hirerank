"use server";

import { revalidatePath } from "next/cache";
import { apiPost } from "@/lib/api-client";
import type { ActionResult } from "@/actions/candidate";

/**
 * Notification mutations. These used to write to Prisma directly; they now call
 * the Render API, which runs the same database code. The exported signatures are
 * unchanged, so every component that imports them keeps working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

export async function markNotificationRead(notificationId: string): Promise<ActionResult> {
  const result = await apiPost<ActionResult>(`/api/notifications/${notificationId}/read`);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/notifications/read-all");
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
