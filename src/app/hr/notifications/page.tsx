import { prisma } from "@/lib/db/prisma";
import { requireHR } from "@/lib/auth/guards";
import { PageHeader } from "@/components/shared";
import { NotificationList } from "@/components/notifications/notification-list";

export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function HrNotificationsPage() {
  const session = await requireHR();
  const notifications = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description="New applications and activity on your jobs." />
      <NotificationList notifications={notifications} />
    </div>
  );
}
