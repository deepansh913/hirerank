"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn, timeAgo } from "@/lib/utils";
import { markAllNotificationsRead, markNotificationRead } from "@/actions/notifications";

export interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: string;
  link: string | null;
  read: boolean;
  createdAt: string | Date;
}

export function NotificationList({ notifications }: { notifications: NotificationRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const unread = notifications.filter((n) => !n.read).length;

  const markAll = () => {
    startTransition(async () => {
      const res = await markAllNotificationsRead();
      if (!res.ok) toast.error(res.error);
      else {
        toast.success("All notifications marked as read.");
        router.refresh();
      }
    });
  };

  const markOne = (id: string) => {
    startTransition(async () => {
      await markNotificationRead(id);
      router.refresh();
    });
  };

  if (notifications.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">No notifications yet.</p>;
  }

  return (
    <div className="space-y-2">
      {unread > 0 && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={markAll} disabled={pending}>
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCheck className="size-3.5" />}
            Mark all read ({unread})
          </Button>
        </div>
      )}
      {notifications.map((n) => (
        <div
          key={n.id}
          className={cn("rounded-lg border border-border bg-card p-4", !n.read && "border-l-2 border-l-primary")}
        >
          <div className="flex items-start justify-between gap-3">
            {n.link ? (
              <Link
                href={n.link}
                onClick={() => {
                  if (!n.read) markOne(n.id);
                }}
                className="min-w-0 flex-1 hover:underline"
              >
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{n.message}</p>
              </Link>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{n.message}</p>
              </div>
            )}
            <div className="flex shrink-0 items-center gap-2">
              {!n.read && <span className="h-2 w-2 rounded-full bg-primary" aria-label="unread" />}
              <span className="text-[11px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
