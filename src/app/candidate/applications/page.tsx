import Link from "next/link";
import { Send } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { PageHeader, EmptyState, StatusBadge, ScoreBadge, statusLabel } from "@/components/shared";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { APPLICATION_STATUSES } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "My Applications" };
export const dynamic = "force-dynamic";

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { candidateId } = await requireCandidateProfile();
  const { status } = await searchParams;
  const statusFilter =
    status && (APPLICATION_STATUSES as readonly string[]).includes(status) ? status : undefined;

  const applications = await prisma.application.findMany({
    where: { candidateId, ...(statusFilter ? { status: statusFilter } : {}) },
    include: { job: { include: { company: true } }, score: true },
    orderBy: { appliedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My applications"
        description="Track every application and its status. Scores are explainable — open one to see the full breakdown."
      />

      <form method="get" className="flex items-end gap-2">
        <div className="space-y-1">
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={statusFilter ?? ""}>
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>{statusLabel(s)}</option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="outline" size="default">Filter</Button>
      </form>

      {applications.length === 0 ? (
        <EmptyState
          title={statusFilter ? `No applications with status “${statusLabel(statusFilter)}”` : "No applications yet"}
          description="Browse open roles and apply with one click."
          actionHref="/candidate/jobs"
          actionLabel="Find jobs"
          icon={<Send className="size-8" />}
        />
      ) : (
        <div className="space-y-3">
          {applications.map((a) => (
            <Link
              key={a.id}
              href={`/candidate/applications/${a.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-sm transition-colors hover:border-foreground/25"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{a.job.title}</p>
                <p className="text-xs text-muted-foreground">
                  {a.job.company.name} · applied {timeAgo(a.appliedAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <ScoreBadge score={a.score?.overallScore ?? null} />
                <StatusBadge status={a.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
