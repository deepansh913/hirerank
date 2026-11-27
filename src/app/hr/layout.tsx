import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireHR } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";

export default async function HrLayout({ children }: { children: React.ReactNode }) {
  let session;
  try {
    session = await requireHR();
  } catch {
    redirect("/auth/hr/login");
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
      role="HR"
      userName={session.name}
      userEmail={session.email}
      notifications={notifications}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  );
}
