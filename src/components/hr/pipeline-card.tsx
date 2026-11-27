"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Select } from "@/components/ui/select";
import { updateApplicationStatus } from "@/actions/hr";
import { STATUS_TRANSITIONS, type ApplicationStatus } from "@/lib/types";
import { statusLabel } from "@/components/shared";

export function PipelineCard({
  applicationId,
  candidateName,
  jobTitle,
  jobId,
  status,
  score,
  appliedAgo,
}: {
  applicationId: string;
  candidateName: string;
  jobTitle: string;
  jobId: string;
  status: string;
  score: number | null;
  appliedAgo: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const allowed = STATUS_TRANSITIONS[status as ApplicationStatus] ?? [];

  const move = (newStatus: string) => {
    if (!newStatus || newStatus === status) return;
    const fd = new FormData();
    fd.set("applicationId", applicationId);
    fd.set("newStatus", newStatus);
    startTransition(async () => {
      const res = await updateApplicationStatus(fd);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(`Moved to ${statusLabel(newStatus)}.`);
        router.refresh();
      }
    });
  };

  return (
    <div className="rounded-md border border-border bg-card p-3 shadow-sm">
      <Link href={`/hr/candidates/${applicationId}`} className="block hover:underline">
        <p className="truncate text-sm font-medium">{candidateName}</p>
        <p className="truncate text-xs text-muted-foreground">{jobTitle}</p>
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2">
        {score != null ? (
          <span className={`text-xs font-semibold tabular-nums ${score >= 75 ? "text-emerald-600 dark:text-emerald-400" : score >= 50 ? "text-amber-600 dark:text-amber-400" : "text-destructive"}`}>
            {score.toFixed(0)}/100
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">unscored</span>
        )}
        <span className="text-[10px] text-muted-foreground">{appliedAgo}</span>
      </div>
      {allowed.length > 0 && (
        <div className="mt-2 flex items-center gap-1.5">
          {pending && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
          <Select
            aria-label={`Move ${candidateName} to another stage`}
            defaultValue=""
            disabled={pending}
            onChange={(e) => move(e.target.value)}
            className="h-7 text-xs"
          >
            <option value="">Move to…</option>
            {allowed.map((s) => (
              <option key={s} value={s}>{statusLabel(s)}</option>
            ))}
          </Select>
        </div>
      )}
      <Link href={`/hr/jobs/${jobId}/applicants`} className="sr-only">Job applicants</Link>
    </div>
  );
}
