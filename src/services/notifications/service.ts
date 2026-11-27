import { prisma } from "@/lib/db/prisma";

type NotificationType = "INFO" | "APPLICATION" | "STATUS" | "JOB" | "SYSTEM";

export async function notify(params: {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title.slice(0, 200),
        message: params.message.slice(0, 1000),
        type: params.type ?? "INFO",
        link: params.link?.slice(0, 500) ?? null,
      },
    });
  } catch (err) {
    // Notifications must never break the main workflow.
    console.error("[notifications] Failed to create notification:", err);
  }
}

export async function notifyMany(
  items: { userId: string; title: string; message: string; type?: NotificationType; link?: string }[],
): Promise<void> {
  for (const item of items) await notify(item);
}
