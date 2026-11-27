"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteResume, setDefaultResume } from "@/actions/candidate";

export function ResumeActions({
  resumeId,
  isDefault,
  usedInApplications,
}: {
  resumeId: string;
  isDefault: boolean;
  usedInApplications: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [confirming, setConfirming] = React.useState(false);

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) => {
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error ?? "Action failed.");
      else {
        toast.success(res.message ?? "Done.");
        setConfirming(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="flex items-center gap-2">
      {!isDefault && (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => run(() => setDefaultResume(resumeId))}
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Star className="size-3.5" />}
          Make default
        </Button>
      )}
      {confirming ? (
        <>
          <Button
            variant="destructive"
            size="sm"
            disabled={pending || usedInApplications > 0}
            onClick={() => run(() => deleteResume(resumeId))}
            title={usedInApplications > 0 ? "This resume is attached to applications and cannot be deleted." : undefined}
          >
            Confirm delete
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Cancel</Button>
        </>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          disabled={usedInApplications > 0}
          onClick={() => setConfirming(true)}
          title={usedInApplications > 0 ? "Attached to applications — cannot delete." : "Delete this resume"}
        >
          <Trash2 className="size-3.5" />
        </Button>
      )}
    </div>
  );
}
