import Link from "next/link";
import { Map, PlusCircle, Briefcase, ArrowRight, History } from "lucide-react";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { listRoadmaps } from "@/services/roadmap/service";
import { PageHeader, EmptyState } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { NewRoadmapDialog } from "@/components/candidate/new-roadmap-dialog";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Career roadmaps" };
export const dynamic = "force-dynamic";

function statusVariant(status: string) {
  if (status === "COMPLETED") return "success" as const;
  if (status === "ARCHIVED") return "secondary" as const;
  return "info" as const;
}

export default async function RoadmapsPage() {
  const { candidateId } = await requireCandidateProfile();
  const roadmaps = await listRoadmaps(candidateId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career roadmaps"
        description="Personalized, step-by-step plans built from your profile and the jobs you target."
        actions={<NewRoadmapDialog />}
      />

      {roadmaps.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={<Map className="size-8" />}
            title="No roadmaps yet"
            description="Create your first roadmap for a target role — or open any job and choose “Prepare for this job”."
            actionHref="/candidate/jobs"
            actionLabel="Browse jobs"
          />
          <div className="flex justify-center gap-2">
            <NewRoadmapDialog />
            <Button asChild variant="outline">
              <Link href="/candidate/jobs">Browse jobs <ArrowRight className="size-4" /></Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {roadmaps.map((r) => (
            <Link key={r.id} href={`/candidate/roadmaps/${r.id}`} className="group">
              <Card className="h-full transition-colors group-hover:border-primary/60">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base group-hover:text-primary">{r.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {r.job ? (
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="size-3.5" /> {r.job.title} · {r.job.company.name}
                          </span>
                        ) : (
                          r.targetRole
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <History className="size-3" /> v{r.version}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-xs text-muted-foreground">{r.summary}</p>
                  <div className="flex items-center gap-2">
                    <Progress value={r.percent} className="h-1.5 flex-1" />
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {r.doneCount}/{r.taskCount} · {r.percent}%
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">Updated {timeAgo(r.updatedAt)}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
