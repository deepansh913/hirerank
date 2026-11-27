import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, Users, Download, CalendarClock } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader, StatusBadge, statusLabel } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { JobActions } from "@/components/hr/job-actions";
import { formatDate, formatSalary, timeAgo } from "@/lib/utils";

export const metadata = { title: "Job overview" };
export const dynamic = "force-dynamic";

export default async function HrJobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const { jobId } = await params;
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: { company: true, _count: { select: { applications: true } } },
  });
  if (!job || job.companyId !== companyId) notFound();

  const requiredSkills = Array.isArray(job.requiredSkills) ? (job.requiredSkills as string[]) : [];
  const preferredSkills = Array.isArray(job.preferredSkills) ? (job.preferredSkills as string[]) : [];

  const byStatus = await prisma.application.groupBy({
    by: ["status"],
    where: { jobId },
    _count: { _all: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/hr/jobs"><ArrowLeft className="size-4" /> All jobs</Link>
        </Button>
      </div>

      <PageHeader
        title={job.title}
        description={`${job.company.name}${job.department ? ` · ${job.department}` : ""} · created ${timeAgo(job.createdAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={job.status} />
            <Button variant="outline" size="sm" asChild>
              <Link href={`/hr/jobs/${job.id}/applicants`}><Users className="size-3.5" /> Applicants ({job._count.applications})</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/hr/jobs/${job.id}/edit`}><Pencil className="size-3.5" /> Edit</Link>
            </Button>
            <JobActions jobId={job.id} status={job.status} canDelete={job.status === "DRAFT"} />
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="whitespace-pre-wrap leading-relaxed">{job.description}</p>
              {job.responsibilities && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Responsibilities</h3>
                  <p className="mt-1 whitespace-pre-wrap">{job.responsibilities}</p>
                </div>
              )}
              {job.requirements && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requirements</h3>
                  <p className="mt-1 whitespace-pre-wrap">{job.requirements}</p>
                </div>
              )}
              {job.benefits && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Benefits</h3>
                  <p className="mt-1 whitespace-pre-wrap">{job.benefits}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{statusLabel(job.employmentType)} · {statusLabel(job.workplaceType)} · {statusLabel(job.experienceLevel)}</p>
              <p className="text-muted-foreground">{job.location ?? "Location not specified"}</p>
              <p>{job.openings} opening{job.openings === 1 ? "" : "s"} · min {job.minExperienceYears} yr experience</p>
              <p className="flex items-center gap-1.5">
                <CalendarClock className="size-3.5 text-muted-foreground" />
                {job.deadline ? `Deadline ${formatDate(job.deadline)}` : "No deadline"}
              </p>
              <p className="border-t border-border pt-2">{formatSalary(job.salaryMin, job.salaryMax, job.currency)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Skills</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Required</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {requiredSkills.length === 0 ? <span className="text-xs text-muted-foreground">None</span> : requiredSkills.map((s) => <Badge key={s} variant="info">{s}</Badge>)}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Preferred</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {preferredSkills.length === 0 ? <span className="text-xs text-muted-foreground">None</span> : preferredSkills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Applicants</CardTitle>
              <CardDescription>{job._count.applications} total</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {byStatus.length === 0 ? (
                <p className="text-sm text-muted-foreground">No applications yet.</p>
              ) : (
                byStatus.map((b) => (
                  <div key={b.status} className="flex items-center justify-between text-sm">
                    <StatusBadge status={b.status} />
                    <span className="tabular-nums text-muted-foreground">{b._count._all}</span>
                  </div>
                ))
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/hr/jobs/${job.id}/applicants`}>View applicants</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={`/api/hr/jobs/${job.id}/applicants/export`} download>
                    <Download className="size-3.5" /> CSV export
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
