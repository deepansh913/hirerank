import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Briefcase, ExternalLink, History } from "lucide-react";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { getRoadmap, getRoadmapVersions, progressSummary } from "@/services/roadmap/service";
import { gapStatusLabel } from "@/services/roadmap/skill-gap";
import { PageHeader, StatusBadge } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RoadmapBoard } from "@/components/candidate/roadmap-board";
import { RoadmapActions } from "@/components/candidate/roadmap-actions";
import type { SkillGapItem } from "@/lib/types";

export const metadata = { title: "Roadmap" };
export const dynamic = "force-dynamic";

const GAP_VARIANT: Record<string, "success" | "warning" | "info" | "secondary" | "destructive"> = {
  DEMONSTRATED: "success",
  PARTIAL: "info",
  NEEDS_IMPROVEMENT: "warning",
  NOT_EVIDENCED: "destructive",
  OPTIONAL: "secondary",
};

export default async function RoadmapDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { candidateId } = await requireCandidateProfile();
  const { id } = await params;

  let roadmap;
  try {
    roadmap = await getRoadmap(candidateId, id);
  } catch {
    notFound();
  }
  const versions = await getRoadmapVersions(candidateId, roadmap.seriesId);
  const summary = progressSummary(roadmap);
  const gap = Array.isArray(roadmap.gapAnalysis) ? (roadmap.gapAnalysis as SkillGapItem[]) : [];

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/candidate/roadmaps"><ArrowLeft className="size-4" /> All roadmaps</Link>
        </Button>
      </div>

      <PageHeader
        title={roadmap.title}
        description={`${roadmap.source === "JOB" ? "Generated from a job posting" : "Manual roadmap"} · version ${roadmap.version}`}
        actions={<RoadmapActions roadmapId={roadmap.id} versions={versions} />}
      />
      <div className="-mt-4 mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {roadmap.job && (
          <Link href={`/candidate/jobs/${roadmap.job.id}`} className="inline-flex items-center gap-1 underline">
            <Briefcase className="size-3.5" /> {roadmap.job.title} · {roadmap.job.company.name}
          </Link>
        )}
        <StatusBadge status={roadmap.status} />
        <span className="inline-flex items-center gap-1 text-xs">
          <History className="size-3.5" /> v{roadmap.version}
        </span>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center gap-3">
            <Progress value={summary.percent} className="h-2 flex-1" />
            <span className="text-sm tabular-nums text-muted-foreground">
              {summary.done}/{summary.total} done · {summary.percent}%
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{roadmap.summary}</p>
        </CardContent>
      </Card>

      {gap.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Skill-gap analysis</CardTitle>
            <CardDescription>
              How your current profile maps to the skills this roadmap targets. Statuses come from your profile skills and resume evidence.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {gap.map((g) => (
                <span key={g.skill} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-1 px-2.5 py-1 text-xs">
                  <Badge variant={GAP_VARIANT[g.status] ?? "secondary"}>{gapStatusLabel(g.status)}</Badge>
                  {g.skill}
                  {!g.required && <span className="text-muted-foreground">(optional)</span>}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <RoadmapBoard roadmapId={roadmap.id} phases={roadmap.phases} />

      {roadmap.resources.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All verified resources</CardTitle>
            <CardDescription>Every link below was fetched and confirmed live on 2026-11-28.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-1.5 md:grid-cols-2">
              {roadmap.resources.map((r) => (
                <li key={r.id}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                    {r.verified ? <BadgeCheck className="size-4 shrink-0 text-sage" /> : null}
                    <span className="truncate">{r.title}</span>
                    <ExternalLink className="size-3.5 shrink-0 opacity-60" />
                  </a>
                  <p className="pl-6 text-xs text-muted-foreground">{r.provider} · {r.kind}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
