import Link from "next/link";
import { Briefcase, PlusCircle, Users, Pencil, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader, EmptyState, StatusBadge, statusLabel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { JobActions } from "@/components/hr/job-actions";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata = { title: "Jobs" };
export const dynamic = "force-dynamic";

export default async function HrJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const { status } = await searchParams;
  const statusFilter = ["DRAFT", "PUBLISHED", "CLOSED"].includes(status ?? "") ? status : undefined;

  const jobs = await prisma.job.findMany({
    where: { companyId, ...(statusFilter ? { status: statusFilter } : {}) },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { applications: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs"
        description="Manage your postings. Drafts are only visible to you; published jobs are open to candidates."
        actions={
          <Button asChild size="sm">
            <Link href="/hr/jobs/new"><PlusCircle className="size-4" /> New job</Link>
          </Button>
        }
      />

      <form method="get" className="flex items-center gap-2">
        <select name="status" defaultValue={statusFilter ?? ""} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="CLOSED">Closed</option>
        </select>
        <Button type="submit" variant="outline" size="default">Filter</Button>
      </form>

      {jobs.length === 0 ? (
        <EmptyState
          title="No jobs yet"
          description="Create your first job posting and publish it to receive applications."
          actionHref="/hr/jobs/new"
          actionLabel="Post a job"
          icon={<Briefcase className="size-8" />}
        />
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-sm"
            >
              <Link href={`/hr/jobs/${job.id}`} className="min-w-0 flex-1 hover:underline">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold">{job.title}</p>
                  <StatusBadge status={job.status} />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {job.location ?? statusLabel(job.workplaceType)} · {statusLabel(job.employmentType)} ·{" "}
                  {job._count.applications} applicant{job._count.applications === 1 ? "" : "s"}
                  {job.deadline && <> · deadline {formatDate(job.deadline)}</>}
                  {" · "}created {timeAgo(job.createdAt)}
                </p>
              </Link>
              <div className="flex shrink-0 items-center gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/hr/jobs/${job.id}/applicants`}>
                    <Users className="size-3.5" /> Applicants ({job._count.applications})
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/hr/jobs/${job.id}/edit`}><Pencil className="size-3.5" /> Edit</Link>
                </Button>
                <JobActions jobId={job.id} status={job.status} canDelete={job.status === "DRAFT"} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
