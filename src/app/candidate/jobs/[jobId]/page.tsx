import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, MapPin, Clock, Users, CalendarClock, ArrowLeft, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { PageHeader, StatusBadge, statusLabel } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SaveJobButton } from "@/components/candidate/save-job-button";
import { ApplyDialog } from "@/components/candidate/apply-dialog";
import { PrepareForJobButton } from "@/components/candidate/prepare-for-job-button";
import { getJobReadiness } from "@/services/roadmap/service";
import { gapStatusLabel } from "@/services/roadmap/skill-gap";
import { formatDate, formatSalary, timeAgo } from "@/lib/utils";

export const metadata = { title: "Job details" };
export const dynamic = "force-dynamic";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{children}</div>
    </div>
  );
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { candidateId } = await requireCandidateProfile();
  const { jobId } = await params;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: { company: true },
  });
  // Candidates may only view published jobs.
  if (!job || job.status !== "PUBLISHED") notFound();

  const [saved, application, resumes, readiness] = await Promise.all([
    prisma.savedJob.findUnique({ where: { candidateId_jobId: { candidateId, jobId } } }),
    prisma.application.findUnique({
      where: { jobId_candidateId: { jobId, candidateId } },
      include: { score: true },
    }),
    prisma.resume.findMany({
      where: { candidateId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      select: { id: true, originalFilename: true, isDefault: true, parsingStatus: true },
    }),
    getJobReadiness(candidateId, jobId),
  ]);

  const deadlinePassed = job.deadline ? new Date(job.deadline) < new Date() : false;
  const canApply = !application && !deadlinePassed;
  const requiredSkills = Array.isArray(job.requiredSkills) ? (job.requiredSkills as string[]) : [];
  const preferredSkills = Array.isArray(job.preferredSkills) ? (job.preferredSkills as string[]) : [];
  const defaultResume = resumes.find((r) => r.isDefault) ?? resumes[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/candidate/jobs"><ArrowLeft className="size-4" /> All jobs</Link>
        </Button>
      </div>

      <PageHeader
        title={job.title}
        description={`${job.company.name}${job.department ? ` · ${job.department}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SaveJobButton jobId={job.id} saved={Boolean(saved)} />
            <div className="w-48">
              <PrepareForJobButton jobId={job.id} existingRoadmapId={readiness.existingRoadmapId} />
            </div>
            {application ? (
              <Button asChild variant="outline">
                <Link href={`/candidate/applications/${application.id}`}>
                  <CheckCircle2 className="size-4" /> Application {statusLabel(application.status)}
                </Link>
              </Button>
            ) : deadlinePassed ? (
              <Button disabled>Deadline passed</Button>
            ) : (
              <ApplyDialog
                jobId={job.id}
                jobTitle={job.title}
                resumes={resumes}
                defaultResumeId={defaultResume?.id ?? null}
              />
            )}
          </div>
        }
      />

      {application && (
        <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          You applied {timeAgo(application.appliedAt)} with status{" "}
          <StatusBadge status={application.status} />
          {application.score && (
            <> — automatic match score <strong className="tabular-nums">{application.score.overallScore.toFixed(0)}/100</strong>{" "}
            (see the <Link href={`/candidate/applications/${application.id}`} className="underline">full breakdown</Link>)</>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">About the role</CardTitle>
              <CardDescription>{job.company.name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Section title="Description">{job.description}</Section>
              <Section title="Responsibilities">{job.responsibilities}</Section>
              <Section title="Requirements">{job.requirements}</Section>
              <Section title="Benefits">{job.benefits}</Section>
              <Section title="About the company">{job.aboutCompany ?? job.company.description}</Section>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Job details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="flex items-center gap-2"><Building2 className="size-4 text-muted-foreground" /> {job.company.name}</p>
              <p className="flex items-center gap-2"><MapPin className="size-4 text-muted-foreground" /> {job.location ?? "Not specified"} · {statusLabel(job.workplaceType)}</p>
              <p className="flex items-center gap-2"><Clock className="size-4 text-muted-foreground" /> {statusLabel(job.employmentType)} · {statusLabel(job.experienceLevel)} level</p>
              <p className="flex items-center gap-2"><Users className="size-4 text-muted-foreground" /> {job.openings} opening{job.openings === 1 ? "" : "s"}</p>
              <p className="flex items-center gap-2">
                <CalendarClock className="size-4 text-muted-foreground" />
                {job.deadline ? `Apply by ${formatDate(job.deadline)}` : "No application deadline"}
              </p>
              <p className="border-t border-border pt-3 font-medium">
                {formatSalary(job.salaryVisible ? job.salaryMin : null, job.salaryVisible ? job.salaryMax : null, job.currency)}
                {!job.salaryVisible && <span className="block text-xs font-normal text-muted-foreground">Salary hidden by employer</span>}
              </p>
              <p className="text-xs text-muted-foreground">Posted {timeAgo(job.createdAt)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Skills</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {requiredSkills.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Required</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {requiredSkills.map((s) => <Badge key={s} variant="info">{s}</Badge>)}
                  </div>
                </div>
              )}
              {preferredSkills.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Preferred</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {preferredSkills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
                  </div>
                </div>
              )}
              {requiredSkills.length === 0 && preferredSkills.length === 0 && (
                <p className="text-sm text-muted-foreground">No specific skills listed.</p>
              )}
              <p className="text-xs text-muted-foreground">
                Minimum experience: {job.minExperienceYears} year{job.minExperienceYears === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your readiness for this role</CardTitle>
              <CardDescription>Computed live from your default resume and profile — applying is never gated on this.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {readiness.score ? (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Resume match score</p>
                  <p className="mt-0.5 text-2xl font-semibold tabular-nums">
                    {readiness.score.overallScore.toFixed(0)}<span className="text-sm text-muted-foreground">/100</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {readiness.score.matchedSkills.length} matched · {readiness.score.missingSkills.length} missing required skill{readiness.score.missingSkills.length === 1 ? "" : "s"} · confidence {readiness.score.confidence.toLowerCase()}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Upload a parsed resume to see your live match score for this job.
                </p>
              )}
              {readiness.gap.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Skill readiness analysis</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {readiness.gap.map((g) => (
                      <Badge
                        key={g.skill}
                        variant={
                          g.status === "DEMONSTRATED" ? "success"
                          : g.status === "PARTIAL" ? "info"
                          : g.status === "NEEDS_IMPROVEMENT" ? "warning"
                          : g.status === "NOT_EVIDENCED" ? "destructive"
                          : "secondary"
                        }
                        title={g.related.length > 0 ? `Related to: ${g.related.join(", ")}` : undefined}
                      >
                        {g.skill}: {gapStatusLabel(g.status)}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <div className="border-t border-border pt-3">
                <PrepareForJobButton jobId={job.id} existingRoadmapId={readiness.existingRoadmapId} />
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  “Prepare for this job” builds a personalized roadmap from the gaps above. You can always apply right away — preparation is optional, never required.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
