"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createManualRoadmapAction } from "@/actions/roadmap";

export function NewRoadmapDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [targetRole, setTargetRole] = React.useState("");
  const [pending, setPending] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetRole.trim()) return;
    setPending(true);
    const res = await createManualRoadmapAction({ targetRole: targetRole.trim() });
    setPending(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Roadmap created.");
    setOpen(false);
    setTargetRole("");
    router.push(`/candidate/roadmaps/${res.roadmapId}`);
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusCircle className="size-4" /> New roadmap
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create a new roadmap"
          onClick={() => !pending && setOpen(false)}
        >
          <form
            onSubmit={onSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-lg border border-border bg-card p-6 shadow-lg"
          >
            <div>
              <h2 className="text-lg font-semibold">New career roadmap</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tell us the role you are aiming for. We build phases and tasks from your profile and verified learning resources.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="target-role">Target role</Label>
              <Input
                id="target-role"
                placeholder="e.g. Backend Engineer, Frontend Developer, DevOps Engineer"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                maxLength={80}
                autoFocus
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending || targetRole.trim().length < 2}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <PlusCircle className="size-4" />}
                Generate roadmap
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
