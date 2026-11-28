"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createResumeAction } from "@/actions/resume-builder";

export function NewResumeDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [prefill, setPrefill] = React.useState(true);
  const [pending, setPending] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await createResumeAction({ title: title.trim() || undefined, prefill });
    setPending(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(prefill ? "Resume created from your profile." : "Blank resume created.");
    setOpen(false);
    router.push(`/candidate/resume-builder/${res.resumeId}`);
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" /> New resume
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create a new resume"
          onClick={() => !pending && setOpen(false)}
        >
          <form onSubmit={onSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-lg border border-border bg-card p-6 shadow-lg">
            <div>
              <h2 className="text-lg font-semibold">New resume</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Start from your HireRank profile (name, contact, skills, experience, education, projects) or from a blank page.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="resume-title">Title (for your list)</Label>
              <Input id="resume-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Backend Engineer resume" maxLength={120} autoFocus />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={prefill} onChange={(e) => setPrefill(e.target.checked)} className="size-4" />
              Prefill from my profile
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancel</Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Create
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}