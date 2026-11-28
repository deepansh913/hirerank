"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Loader2, Map } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { prepareForJobAction } from "@/actions/roadmap";

export function PrepareForJobButton({ jobId, existingRoadmapId }: { jobId: string; existingRoadmapId: string | null }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function onClick() {
    if (existingRoadmapId) {
      router.push(`/candidate/roadmaps/${existingRoadmapId}`);
      return;
    }
    setPending(true);
    const res = await prepareForJobAction(jobId);
    setPending(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Your personalized roadmap for this job is ready.");
    router.push(`/candidate/roadmaps/${res.roadmapId}`);
    router.refresh();
  }

  return (
    <Button onClick={onClick} disabled={pending} className="w-full" variant={existingRoadmapId ? "outline" : "default"}>
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : existingRoadmapId ? (
        <Map className="size-4" />
      ) : (
        <GraduationCap className="size-4" />
      )}
      {existingRoadmapId ? "Open your roadmap for this job" : "Prepare for this job"}
    </Button>
  );
}
