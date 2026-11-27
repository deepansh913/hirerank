import Link from "next/link";
import { Columns3 } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader, EmptyState, statusLabel } from "@/components/shared";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { PipelineCard } from "@/components/hr/pipeline-card";
import { APPLICATION_STATUSES } from "@/lib/types";
import { timeAgo } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const metadata = { title: "Pipeline" };
export const dynamic = "force-dynamic";

const COLUMN_ORDER = ["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "HIRED", "REJECTED", "WITHDRAWN"] as const;

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const { jobId } = await searchParams;

  const jobs = await prisma.job.findMany({
    where: { companyId },
    select: { id: true, title: true },
    orderBy: { createdAt: "desc" },
  });
  const jobFilter = jobId && jobs.some((j) => j.id === jobId) ? jobId : undefined;

  const applications = await prisma.application.findMany({
    where: { job: { companyId }, ...(jobFilter ? { jobId: jobFilter } : {}) },
    include: {
      candidate: { include: { user: true } },
      job: { select: { id: true, title: true } },
      score: true,
    },
    orderBy: { appliedAt: "desc" },
  });

  const byStatus = new Map<string, typeof applications>();
  for (const a of applications) {
    const list = byStatus.get(a.status) ?? [];
    list.push(a);
    byStatus.set(a.status, list);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment pipeline"
        description="Drag-free kanban: use “Move to…” on a card to advance a candidate. Candidates are notified automatically."
      />

      <form method="get" className="flex items-end gap-2">
        <div className="space-y-1">
          <label htmlFor="jobId" className="text-sm font-medium">Job</label>
          <Select id="jobId" name="jobId" defaultValue={jobFilter ?? ""}>
            <option value="">All jobs</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="outline">Filter</Button>
      </form>

      {applications.length === 0 ? (
        <EmptyState
          title="Pipeline is empty"
          description="Applications to your published jobs will appear here, grouped by stage."
          icon={<Columns3 className="size-8" />}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {COLUMN_ORDER.map((status) => {
            const list = byStatus.get(status) ?? [];
            return (
              <div key={status} className="rounded-lg border border-border bg-muted/20 p-2">
                <div className="flex items-center justify-between px-1 pb-2 pt-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wide">{statusLabel(status)}</h2>
                  <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-medium tabular-nums">{list.length}</span>
                </div>
                <div className="space-y-2">
                  {list.map((a) => (
                    <PipelineCard
                      key={a.id}
                      applicationId={a.id}
                      candidateName={a.candidate.user.name}
                      jobTitle={a.job.title}
                      jobId={a.job.id}
                      status={a.status}
                      score={a.score?.overallScore ?? null}
                      appliedAgo={timeAgo(a.appliedAt)}
                    />
                  ))}
                  {list.length === 0 && (
                    <p className="px-1 pb-1 text-[11px] text-muted-foreground">—</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
