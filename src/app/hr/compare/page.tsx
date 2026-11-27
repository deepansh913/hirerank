import Link from "next/link";
import { notFound } from "next/navigation";
import { GitCompare, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader, EmptyState, StatusBadge, ScoreBadge, ScoreBreakdownBars, statusLabel } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { timeAgo } from "@/lib/utils";
import type { EvidenceItem, ScoreBreakdown } from "@/lib/types";

export const metadata = { title: "Compare Candidates" };
export const dynamic = "force-dynamic";

const MAX_COMPARE = 4;

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string; ids?: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const sp = await searchParams;
  const jobId = sp.jobId ?? "";
  const ids = (sp.ids ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, MAX_COMPARE);

  if (!jobId || ids.length < 2) {
    return (
      <div className="space-y-6">
        <PageHeader title="Compare candidates" description="Select 2–4 applicants on a job's applicants page to compare them side by side." />
        <EmptyState
          title="Nothing to compare yet"
          description="Go to a job's applicants list, tick the checkboxes and press “Compare”."
          icon={<GitCompare className="size-8" />}
        />
      </div>
    );
  }

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.companyId !== companyId) notFound();

  const applications = await prisma.application.findMany({
    where: { id: { in: ids }, jobId },
    include: {
      candidate: { include: { user: true } },
      resume: true,
      score: true,
    },
    orderBy: { appliedAt: "desc" },
  });

  // Preserve the order the user selected.
  const ordered = ids
    .map((id) => applications.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href={`/hr/jobs/${jobId}/applicants`}><ArrowLeft className="size-4" /> Back to applicants</Link>
        </Button>
      </div>

      <PageHeader
        title={`Compare — ${job.title}`}
        description={`${ordered.length} candidate${ordered.length === 1 ? "" : "s"} compared on the same job. Scores are explainable and identical in methodology for everyone.`}
      />

      <div className={`grid gap-4 md:grid-cols-2 ${ordered.length > 2 ? "xl:grid-cols-4" : "xl:grid-cols-2"}`}>
        {ordered.map((a) => {
          const breakdown = a.score?.breakdown as ScoreBreakdown | null;
          const matched = (a.score?.matchedSkills as string[] | undefined) ?? [];
          const missing = (a.score?.missingSkills as string[] | undefined) ?? [];
          const evidence = (a.score?.evidence as EvidenceItem[] | undefined) ?? [];
          return (
            <Card key={a.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">{a.candidate.user.name}</CardTitle>
                    <CardDescription className="truncate">{a.candidate.user.email}</CardDescription>
                  </div>
                  <ScoreBadge score={a.score?.overallScore ?? null} />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <StatusBadge status={a.status} />
                  <span className="text-[11px] text-muted-foreground">applied {timeAgo(a.appliedAt)}</span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                {breakdown ? (
                  <div className="space-y-2">
                    {(Object.keys(breakdown) as (keyof ScoreBreakdown)[]).map((key) => {
                      const c = breakdown[key];
                      const pct = c.max > 0 ? Math.round((c.score / c.max) * 100) : 0;
                      return (
                        <div key={key}>
                          <div className="flex justify-between text-[11px]">
                            <span className="text-muted-foreground">{statusLabel(key).replace(/_/g, " ")}</span>
                            <span className="tabular-nums">{c.score.toFixed(1)}/{c.max}</span>
                          </div>
                          <Progress value={pct} className="mt-0.5 h-1.5" />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Not scored (resume not parsed).</p>
                )}

                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Matched ({matched.length})</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {matched.length === 0 ? <span className="text-[11px] text-muted-foreground">—</span> : matched.slice(0, 10).map((s) => <Badge key={s} variant="success" className="text-[10px]">{s}</Badge>)}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Missing required ({missing.length})</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {missing.length === 0 ? <span className="text-[11px] text-muted-foreground">—</span> : missing.slice(0, 10).map((s) => <Badge key={s} variant="destructive" className="text-[10px]">{s}</Badge>)}
                  </div>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {evidence.filter((e) => e.snippet).length} evidence snippet{evidence.filter((e) => e.snippet).length === 1 ? "" : "s"}
                  {a.score && <> · confidence {statusLabel(a.score.confidence)}</>}
                </div>
                <div className="mt-auto">
                  <Button variant="outline" size="sm" asChild className="w-full">
                    <Link href={`/hr/candidates/${a.id}`}>Open full review</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
