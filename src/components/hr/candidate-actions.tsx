"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Loader2, RefreshCw, Send, StickyNote, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  updateApplicationStatus,
  saveNote,
  deleteNote,
  scheduleInterview,
  saveInterviewFeedback,
  rescoreApplication,
} from "@/actions/hr";
import { STATUS_TRANSITIONS, type ApplicationStatus } from "@/lib/types";
import { statusLabel } from "@/components/shared";

// ── Status changer ─────────────────────────────────────────────────────

export function StatusChanger({
  applicationId,
  currentStatus,
}: {
  applicationId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const allowed = STATUS_TRANSITIONS[currentStatus as ApplicationStatus] ?? [];
  const [target, setTarget] = React.useState<string>(allowed[0] ?? "");

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!target) return;
    const fd = new FormData(e.currentTarget);
    fd.set("applicationId", applicationId);
    fd.set("newStatus", target);
    startTransition(async () => {
      const res = await updateApplicationStatus(fd);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Status updated.");
        router.refresh();
      }
    });
  };

  if (allowed.length === 0) {
    return <p className="text-xs text-muted-foreground">This application is in a final state ({statusLabel(currentStatus)}).</p>;
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="applicationId" value={applicationId} />
      <div className="space-y-1">
        <Label htmlFor="newStatus">Move to</Label>
        <Select id="newStatus" name="newStatus" value={target} onChange={(e) => setTarget(e.target.value)}>
          {allowed.map((s) => (
            <option key={s} value={s}>{statusLabel(s)}</option>
          ))}
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="note">Note (optional, shown to candidate)</Label>
        <Input id="note" name="note" placeholder="e.g. Strong system design" />
      </div>
      <Button type="submit" size="sm" disabled={pending || !target}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
        Update status
      </Button>
    </form>
  );
}

// ── Rescore ────────────────────────────────────────────────────────────

export function RescoreButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await rescoreApplication(applicationId);
          if (!res.ok) toast.error(res.error);
          else {
            toast.success(res.message ?? "Rescored.");
            router.refresh();
          }
        })
      }
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
      Recalculate score
    </Button>
  );
}

// ── Notes ──────────────────────────────────────────────────────────────

export interface NoteItem {
  id: string;
  content: string;
  authorName: string;
  authorId: string;
  createdAt: string;
  canManage: boolean;
}

export function NotesManager({
  applicationId,
  notes,
}: {
  applicationId: string;
  notes: NoteItem[];
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("applicationId", applicationId);
    startTransition(async () => {
      const res = await saveNote(fd);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success("Note added.");
        (e.target as HTMLFormElement).reset();
        router.refresh();
      }
    });
  };

  const remove = (noteId: string) => {
    startTransition(async () => {
      const res = await deleteNote(noteId, applicationId);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success("Note deleted.");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-3">
      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet. Notes are private to your company.</p>
      ) : (
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="rounded-md border border-border bg-muted/30 p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="whitespace-pre-wrap">{n.content}</p>
                {n.canManage && (
                  <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Delete note" onClick={() => remove(n.id)} disabled={pending}>
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {n.authorName} · {new Date(n.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
              </p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-2">
        <div className="space-y-1">
          <Label htmlFor="content" className="flex items-center gap-1.5"><StickyNote className="size-3.5" /> Add a private note</Label>
          <Textarea id="content" name="content" rows={2} maxLength={5000} placeholder="e.g. Great communication in the screening call…" required />
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
          Add note
        </Button>
      </form>
    </div>
  );
}

// ── Interview scheduler ────────────────────────────────────────────────

export function InterviewScheduler({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("applicationId", applicationId);
    startTransition(async () => {
      const res = await scheduleInterview(fd);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Interview scheduled.");
        (e.target as HTMLFormElement).reset();
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="scheduledAt">Date & time *</Label>
        <Input id="scheduledAt" name="scheduledAt" type="datetime-local" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="locationOrLink">Location / meeting link</Label>
        <Input id="locationOrLink" name="locationOrLink" placeholder="Zoom link or office address" />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="notes">Notes for the candidate</Label>
        <Textarea id="notes" name="notes" rows={2} placeholder="Anything they should prepare…" />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <CalendarPlus className="size-3.5" />}
          Schedule interview (moves to Interview stage)
        </Button>
      </div>
    </form>
  );
}

// ── Interview feedback ─────────────────────────────────────────────────

export function InterviewFeedbackForm({
  interviewId,
  initialFeedback,
  initialStatus,
}: {
  interviewId: string;
  initialFeedback: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("interviewId", interviewId);
    startTransition(async () => {
      const res = await saveInterviewFeedback(fd);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Feedback saved.");
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-2 border-t border-border pt-3">
      <div className="space-y-1.5">
        <Label htmlFor={`feedback-${interviewId}`}>Feedback</Label>
        <Textarea id={`feedback-${interviewId}`} name="feedback" rows={2} defaultValue={initialFeedback} maxLength={5000} />
      </div>
      <div className="flex items-end gap-2">
        <div className="space-y-1.5">
          <Label htmlFor={`status-${interviewId}`}>Status</Label>
          <Select id={`status-${interviewId}`} name="status" defaultValue={initialStatus}>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : "Save"}
        </Button>
      </div>
    </form>
  );
}
