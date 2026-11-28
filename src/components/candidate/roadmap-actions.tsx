"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, Archive, Trash2, Loader2, History } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { archiveRoadmapAction, deleteRoadmapAction, regenerateRoadmapAction } from "@/actions/roadmap";

export function RoadmapActions({
  roadmapId,
  versions,
}: {
  roadmapId: string;
  versions: { id: string; version: number; status: string }[];
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState<string | null>(null);

  async function run(kind: "regenerate" | "archive" | "delete") {
    setPending(kind);
    try {
      if (kind === "regenerate") {
        const res = await regenerateRoadmapAction(roadmapId);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success("New roadmap version created — your completed progress was carried over.");
        router.push(`/candidate/roadmaps/${res.roadmapId}`);
        router.refresh();
      } else if (kind === "archive") {
        const res = await archiveRoadmapAction(roadmapId);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success("Roadmap archived.");
        router.push("/candidate/roadmaps");
        router.refresh();
      } else {
        if (!window.confirm("Delete this roadmap and all its progress? This cannot be undone.")) return;
        const res = await deleteRoadmapAction(roadmapId);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success("Roadmap deleted.");
        router.push("/candidate/roadmaps");
        router.refresh();
      }
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => void run("regenerate")} disabled={pending !== null}>
        {pending === "regenerate" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        Regenerate (keeps progress)
      </Button>
      <Button variant="outline" size="sm" onClick={() => void run("archive")} disabled={pending !== null}>
        {pending === "archive" ? <Loader2 className="size-4 animate-spin" /> : <Archive className="size-4" />}
        Archive
      </Button>
      <Button variant="destructive" size="sm" onClick={() => void run("delete")} disabled={pending !== null}>
        {pending === "delete" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
        Delete
      </Button>
      {versions.length > 1 && (
        <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
          <History className="size-3.5" />
          {versions.map((v) => (
            <Link
              key={v.id}
              href={`/candidate/roadmaps/${v.id}`}
              className={v.id === roadmapId ? "font-semibold text-foreground underline" : "hover:underline"}
            >
              v{v.version}
            </Link>
          ))}
        </span>
      )}
    </div>
  );
}
