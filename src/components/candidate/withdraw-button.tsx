"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { withdrawApplication } from "@/actions/candidate";

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [confirming, setConfirming] = React.useState(false);

  const run = () => {
    startTransition(async () => {
      const res = await withdrawApplication(applicationId);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Withdrawn.");
        setConfirming(false);
        router.refresh();
      }
    });
  };

  if (!confirming) {
    return (
      <Button variant="outline" size="sm" onClick={() => setConfirming(true)} disabled={pending}>
        <Undo2 className="size-3.5" /> Withdraw application
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Button variant="destructive" size="sm" onClick={run} disabled={pending}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Undo2 className="size-3.5" />}
        Confirm withdrawal
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
        Cancel
      </Button>
    </div>
  );
}
