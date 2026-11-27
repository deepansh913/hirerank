import Link from "next/link";
import { Bookmark } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { PageHeader, EmptyState, StatusBadge, statusLabel } from "@/components/shared";
import { SaveJobButton } from "@/components/candidate/save-job-button";
import { formatSalary, timeAgo } from "@/lib/utils";

export const metadata = { title: "Saved Jobs" };
export const dynamic = "force-dynamic";

export default async function SavedJobsPage() {
  const { candidateId } = await requireCandidateProfile();

  const saved = await prisma.savedJob.findMany({
    where: { candidateId },
    include: { job: { include: { company: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved jobs"
        description="Roles you bookmarked. Only published roles can be applied to."
      />

      {saved.length === 0 ? (
        <EmptyState
          title="No saved jobs yet"
          description="Tap “Save job” on any role you like and it will appear here."
          actionHref="/candidate/jobs"
          actionLabel="Browse jobs"
          icon={<Bookmark className="size-8" />}
        />
      ) : (
        <div className="space-y-3">
          {saved.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-sm"
            >
              <Link href={`/candidate/jobs/${s.jobId}`} className="min-w-0 flex-1 hover:underline">
                <p className="truncate text-sm font-semibold">{s.job.title}</p>
                <p className="text-xs text-muted-foreground">
                  {s.job.company.name} · {s.job.location ?? statusLabel(s.job.workplaceType)} ·{" "}
                  {formatSalary(s.job.salaryVisible ? s.job.salaryMin : null, s.job.salaryVisible ? s.job.salaryMax : null, s.job.currency)}
                  {" · "}saved {timeAgo(s.createdAt)}
                </p>
              </Link>
              <div className="flex shrink-0 items-center gap-2">
                {s.job.status === "PUBLISHED" ? (
                  <StatusBadge status="PUBLISHED" />
                ) : (
                  <StatusBadge status={s.job.status} />
                )}
                <SaveJobButton jobId={s.jobId} saved />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
