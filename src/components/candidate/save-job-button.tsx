"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleSaveJob } from "@/actions/candidate";

export function SaveJobButton({ jobId, saved }: { jobId: string; saved: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const onClick = () => {
    startTransition(async () => {
      const res = await toggleSaveJob(jobId);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Updated.");
        router.refresh();
      }
    });
  };

  return (
    <Button variant={saved ? "default" : "outline"} onClick={onClick} disabled={pending}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
      {saved ? "Saved" : "Save job"}
    </Button>
  );
}
