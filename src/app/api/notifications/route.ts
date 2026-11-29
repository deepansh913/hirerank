import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireUser, AuthError } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

// GET /api/notifications — the signed-in user's latest notifications + unread
// count. Loaded client-side by the header bell so page renders never block on
// these two queries.
export async function GET() {
  let userId: string;
  try {
    const session = await requireUser();
    userId = session.userId;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
    }
    throw err;
  }
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);
  return NextResponse.json({ ok: true, notifications, unreadCount });
}