import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireCandidate } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  let session;
  try {
    session = await requireCandidate();
  } catch {
    redirect("/auth/candidate/login");
  }
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.notification.count({ where: { userId: session.userId, read: false } }),
  ]);

  return (
    <AppShell
      role="CANDIDATE"
      userName={session.name}
      userEmail={session.email}
      notifications={notifications}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  );
}
