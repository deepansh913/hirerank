"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { applyToJob } from "@/actions/candidate";

export interface ResumeOption {
  id: string;
  originalFilename: string;
  isDefault: boolean;
  parsingStatus: string;
}

export function ApplyDialog({
  jobId,
  jobTitle,
  resumes,
  defaultResumeId,
}: {
  jobId: string;
  jobTitle: string;
  resumes: ResumeOption[];
  defaultResumeId: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [resumeId, setResumeId] = React.useState(defaultResumeId ?? resumes[0]?.id ?? "");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("jobId", jobId);
    fd.set("resumeId", resumeId);
    startTransition(async () => {
      const res = await applyToJob(fd);
      if (!res.ok) {
        toast.error(res.error);
      } else {
        toast.success(res.message ?? "Application submitted!");
        setOpen(false);
        router.refresh();
      }
    });
  };

  if (resumes.length === 0) {
    return (
      <Button disabled title="Upload a resume first">
        <Send className="size-4" /> Apply — upload a resume first
      </Button>
    );
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Send className="size-4" /> Apply now
      </Button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Apply to ${jobTitle}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Apply to {jobTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your application is scored automatically against the job requirements. You can see the full, explainable
              breakdown afterwards.
            </p>
            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <input type="hidden" name="jobId" value={jobId} />
              <div className="space-y-1.5">
                <Label htmlFor="resumeId">Resume</Label>
                <Select
                  id="resumeId"
                  name="resumeId"
                  value={resumeId}
                  onChange={(e) => setResumeId(e.target.value)}
                  required
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.originalFilename}
                      {r.isDefault ? " (default)" : ""}
                      {r.parsingStatus !== "COMPLETED" ? " — not parsed" : ""}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="coverLetter">Cover letter (optional)</Label>
                <Textarea
                  id="coverLetter"
                  name="coverLetter"
                  rows={5}
                  maxLength={5000}
                  placeholder="Why are you a great fit for this role?"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
                  Cancel
                </Button>
                <Button type="submit" disabled={pending || !resumeId}>
                  {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  {pending ? "Submitting…" : "Submit application"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
