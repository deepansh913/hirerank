import { Router } from "express";
import { prisma } from "@/lib/db/prisma";
import { requireUser, AuthError } from "@/lib/auth/guards";
import { authStatus, errorBody, errorStatus, json } from "../lib/http";

/**
 * GET /api/notifications — the signed-in user's latest notifications + unread
 * count. Proves the request-store session reaches the shared guard layer.
 */
export const notificationsRouter = Router();

notificationsRouter.get("/", async (_req, res) => {
  try {
    const session = await requireUser();
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.notification.count({ where: { userId: session.userId, read: false } }),
    ]);
    json(res, 200, { ok: true, notifications, unreadCount });
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: err instanceof Error ? err.message : "Not allowed." });
      return;
    }
    throw err;
  }
});
// POST /:notificationId/read — mark one of the user's own notifications read.
notificationsRouter.post("/:notificationId/read", async (req, res) => {
  let userId: string;
  try {
    const session = await requireUser();
    userId = session.userId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    const notification = await prisma.notification.findUnique({ where: { id: req.params.notificationId } });
    if (!notification || notification.userId !== userId) {
      json(res, 404, { ok: false, error: "Notification not found." });
      return;
    }
    await prisma.notification.update({ where: { id: req.params.notificationId }, data: { read: true } });
    json(res, 200, { ok: true });
  } catch (err) {
    console.error("[api] mark notification read:", err);
    json(res, 500, { ok: false, error: "Could not update the notification." });
  }
});

// POST /read-all — mark every unread notification for this user read.
notificationsRouter.post("/read-all", async (_req, res) => {
  let userId: string;
  try {
    const session = await requireUser();
    userId = session.userId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
    json(res, 200, { ok: true });
  } catch (err) {
    console.error("[api] mark all notifications read:", err);
    json(res, 500, { ok: false, error: "Could not update notifications." });
  }
});
