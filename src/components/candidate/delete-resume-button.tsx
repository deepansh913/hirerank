"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteResumeAction } from "@/actions/resume-builder";

export function DeleteResumeButton({ resumeId, title }: { resumeId: string; title: string }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function onClick() {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setPending(true);
    const res = await deleteResumeAction(resumeId);
    setPending(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Resume deleted.");
    router.refresh();
  }

  return (
    <Button size="icon" variant="ghost" onClick={onClick} disabled={pending} aria-label={`Delete ${title}`}>
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
    </Button>
  );
}