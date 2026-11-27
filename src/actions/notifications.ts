"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireUser, AuthError } from "@/lib/auth/guards";
import type { ActionResult } from "@/actions/candidate";

export async function markNotificationRead(notificationId: string): Promise<ActionResult> {
  try {
    const session = await requireUser();
    const n = await prisma.notification.findUnique({ where: { id: notificationId } });
    if (!n || n.userId !== session.userId) return { ok: false, error: "Notification not found." };
    await prisma.notification.update({ where: { id: notificationId }, data: { read: true } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not update the notification." };
  }
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  try {
    const session = await requireUser();
    await prisma.notification.updateMany({
      where: { userId: session.userId, read: false },
      data: { read: true },
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not update notifications." };
  }
}
