"use client";

import * as React from "react";
import { CheckCircle2, Circle, Loader2, PlayCircle, SkipForward, BookOpen, Wrench, FolderGit2, ClipboardCheck, BookMarked, ExternalLink, BadgeCheck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { updateTaskStatusAction } from "@/actions/roadmap";

type Resource = { id: string; title: string; url: string; provider: string | null; kind: string; verified: boolean };
type Task = {
  id: string;
  key: string;
  title: string;
  description: string | null;
  kind: string;
  status: string;
  estimatedHours: number | null;
  resources: Resource[];
};
type Phase = { id: string; order: number; title: string; description: string | null; targetWeeks: number | null; tasks: Task[] };

const STATUS_CYCLE = ["TODO", "IN_PROGRESS", "DONE", "SKIPPED"] as const;

const STATUS_STYLE: Record<string, string> = {
  TODO: "border-slate/50 bg-surface-1 text-slate",
  IN_PROGRESS: "border-copper bg-copper/15 text-copper",
  DONE: "border-sage/60 bg-sage/15 text-sage",
  SKIPPED: "border-border bg-muted text-muted-foreground",
};

const KIND_ICON: Record<string, React.ElementType> = {
  LEARN: BookOpen,
  PRACTICE: Wrench,
  PROJECT: FolderGit2,
  ASSESSMENT: ClipboardCheck,
  READ: BookMarked,
};

export function RoadmapBoard({ roadmapId, phases }: { roadmapId: string; phases: Phase[] }) {
  const [selectedKey, setSelectedKey] = React.useState<string | null>(null);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [localStatus, setLocalStatus] = React.useState<Record<string, string>>({});

  const allTasks = phases.flatMap((p) => p.tasks);
  const selected = allTasks.find((t) => t.key === selectedKey) ?? null;

  async function cycleStatus(task: Task) {
    const current = localStatus[task.key] ?? task.status;
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(current as (typeof STATUS_CYCLE)[number]) + 1) % STATUS_CYCLE.length];
    setBusyKey(task.key);
    setLocalStatus((s) => ({ ...s, [task.key]: next }));
    const res = await updateTaskStatusAction(roadmapId, task.key, next);
    setBusyKey(null);
    if (!res.ok) {
      setLocalStatus((s) => ({ ...s, [task.key]: current }));
      toast.error(res.error);
      return;
    }
    toast.success(`Task marked ${next.replace("_", " ").toLowerCase()} (${res.percent}% complete)`);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {/* Phase board */}
      <div className="nice-scroll overflow-x-auto">
        <div className="flex min-w-max gap-4">
          {phases.map((phase) => (
            <div key={phase.id} className="w-72 shrink-0 rounded-lg border border-border bg-card p-3">
              <div className="mb-3 border-b border-border pb-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Phase {phase.order + 1}{phase.targetWeeks ? ` · ~${phase.targetWeeks} wk` : ""}
                </p>
                <h3 className="text-sm font-semibold">{phase.title}</h3>
                {phase.description && <p className="mt-1 text-xs text-muted-foreground">{phase.description}</p>}
              </div>
              <div className="space-y-2">
                {phase.tasks.map((task) => {
                  const status = localStatus[task.key] ?? task.status;
                  const KindIcon = KIND_ICON[task.kind] ?? BookOpen;
                  const isSelected = selectedKey === task.key;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedKey(isSelected ? null : task.key)}
                      className={cn(
                        "block w-full rounded-md border p-2.5 text-left transition-all",
                        STATUS_STYLE[status],
                        isSelected && "ring-2 ring-ring",
                      )}
                      aria-pressed={isSelected}
                    >
                      <div className="flex items-center gap-2">
                        <KindIcon className="size-3.5 shrink-0 opacity-80" />
                        <span className={cn("flex-1 text-xs font-medium leading-snug", status === "DONE" && "line-through opacity-80")}>
                          {task.title}
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          title={`Mark ${STATUS_CYCLE[(STATUS_CYCLE.indexOf(status as (typeof STATUS_CYCLE)[number]) + 1) % STATUS_CYCLE.length]}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            void cycleStatus(task);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              void cycleStatus(task);
                            }
                          }}
                          className="rounded p-0.5 hover:bg-background/40"
                        >
                          {busyKey === task.key ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : status === "DONE" ? (
                            <CheckCircle2 className="size-3.5" />
                          ) : status === "IN_PROGRESS" ? (
                            <PlayCircle className="size-3.5" />
                          ) : status === "SKIPPED" ? (
                            <SkipForward className="size-3.5" />
                          ) : (
                            <Circle className="size-3.5" />
                          )}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-wide opacity-70">
                        <span>{task.kind}</span>
                        {task.estimatedHours != null && <span>· {task.estimatedHours}h</span>}
                        <span>· {status.replace("_", " ")}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail panel */}
      <aside className="rounded-lg border border-border bg-card p-4 lg:sticky lg:top-20 lg:self-start">
        {selected ? (
          <div className="space-y-3">
            <div>
              <Badge variant="secondary">{selected.kind}</Badge>{" "}
              <Badge variant={selected.status === "DONE" ? "success" : "info"}>{(localStatus[selected.key] ?? selected.status).replace("_", " ")}</Badge>
              <h3 className="mt-2 text-sm font-semibold">{selected.title}</h3>
              {selected.description && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{selected.description}</p>}
              {selected.estimatedHours != null && (
                <p className="mt-1 text-xs text-muted-foreground">Estimated: {selected.estimatedHours} hours</p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Verified resources</p>
              <ul className="mt-2 space-y-1.5">
                {selected.resources.map((r) => (
                  <li key={r.id}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs text-primary hover:underline"
                    >
                      {r.verified ? <BadgeCheck className="size-3.5 shrink-0 text-sage" /> : null}
                      <span className="truncate">{r.title}</span>
                      <ExternalLink className="size-3 shrink-0 opacity-60" />
                    </a>
                    <p className="pl-5 text-[10px] text-muted-foreground">{r.provider} · {r.kind}{r.verified ? " · link verified" : ""}</p>
                  </li>
                ))}
                {selected.resources.length === 0 && (
                  <li className="text-xs text-muted-foreground">No resources attached to this task.</li>
                )}
              </ul>
            </div>
            <button
              type="button"
              onClick={() => void cycleStatus(selected)}
              className="w-full rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
            >
              Mark as {STATUS_CYCLE[(STATUS_CYCLE.indexOf((localStatus[selected.key] ?? selected.status) as (typeof STATUS_CYCLE)[number]) + 1) % STATUS_CYCLE.length].replace("_", " ").toLowerCase()}
            </button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Select a task node on the board to see its details and verified resources. Click the status icon to cycle TODO → In progress → Done → Skipped.
          </p>
        )}
      </aside>
    </div>
  );
}
