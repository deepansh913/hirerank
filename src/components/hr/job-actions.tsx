"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { deleteJob, duplicateJob, setJobStatus } from "@/actions/hr";
import type { JobStatus } from "@/lib/types";

const NEXT_STATUSES: { value: JobStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Publish" },
  { value: "CLOSED", label: "Close" },
];

export function JobActions({
  jobId,
  status,
  canDelete,
}: {
  jobId: string;
  status: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) => {
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Done.");
        setConfirmingDelete(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <Select
        aria-label="Change job status"
        defaultValue={status}
        disabled={pending}
        onChange={(e) => run(() => setJobStatus(jobId, e.target.value as JobStatus))}
      >
        {NEXT_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
            {s.value === status ? " (current)" : ""}
          </option>
        ))}
      </Select>
      <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => duplicateJob(jobId))} title="Duplicate as draft">
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Copy className="size-3.5" />}
      </Button>
      {canDelete &&
        (confirmingDelete ? (
          <>
            <Button variant="destructive" size="sm" disabled={pending} onClick={() => run(() => deleteJob(jobId))}>
              Confirm
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(true)} title="Delete draft">
            <Trash2 className="size-3.5" />
          </Button>
        ))}
    </div>
  );
}
