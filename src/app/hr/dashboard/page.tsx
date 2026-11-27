import Link from "next/link";
import { Briefcase, Users, Eye, Star, Trophy, PlusCircle, ArrowRight, FileText } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { getHrAnalytics } from "@/services/analytics/service";
import { PageHeader, StatCard, StatusBadge, ScoreBadge, EmptyState } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Recruiter Dashboard" };
export const dynamic = "force-dynamic";

export default async function HrDashboardPage() {
  const { session, companyId } = await requireHRCompany();

  const [company, analytics, recentApplications, recentJobs] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    getHrAnalytics(companyId, 30),
    prisma.application.findMany({
      where: { job: { companyId } },
      include: {
        job: { select: { id: true, title: true } },
        candidate: { include: { user: true } },
        score: true,
      },
      orderBy: { appliedAt: "desc" },
      take: 8,
    }),
    prisma.job.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { applications: true } } },
    }),
  ]);

  const t = analytics.totals;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${session.name.split(" ")[0]}`}
        description={company ? `${company.name} — recruiter workspace` : "Set up your company profile to get started."}
        actions={
          <Button asChild size="sm">
            <Link href="/hr/jobs/new"><PlusCircle className="size-4" /> Post a job</Link>
          </Button>
        }
      />

      {!company?.description && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
          Complete your{" "}
          <Link href="/hr/company" className="font-medium underline">company profile</Link> so candidates can learn about you.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Open jobs" value={t.jobsPublished} hint={`${t.jobsDraft} draft · ${t.jobsClosed} closed`} href="/hr/jobs" />
        <StatCard label="Total applications" value={t.applicationsTotal} hint={`${t.applicationsLastDays} in last 30 days`} href="/hr/pipeline" />
        <StatCard label="Awaiting review" value={t.awaitingReview} href="/hr/pipeline" />
        <StatCard
          label="Hired"
          value={t.hired}
          hint={`avg score ${t.averageScore != null ? t.averageScore.toFixed(1) : "—"} · hire rate ${analytics.rates.hireRate}%`}
          href="/hr/analytics"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base"><Users className="size-4" /> Recent applicants</CardTitle>
              <CardDescription>Latest applications across all your jobs.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild><Link href="/hr/pipeline">Pipeline <ArrowRight className="size-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentApplications.length === 0 ? (
              <EmptyState
                title="No applications yet"
                description="Publish a job and candidates will start applying."
                actionHref="/hr/jobs/new"
                actionLabel="Post a job"
              />
            ) : (
              recentApplications.map((a) => (
                <Link
                  key={a.id}
                  href={`/hr/candidates/${a.id}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-border p-3 transition-colors hover:border-foreground/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.candidate.user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.job.title} · {timeAgo(a.appliedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ScoreBadge score={a.score?.overallScore ?? null} />
                    <StatusBadge status={a.status} />
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base"><Briefcase className="size-4" /> Your jobs</CardTitle>
              <CardDescription>Recently created roles.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild><Link href="/hr/jobs">All jobs <ArrowRight className="size-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentJobs.length === 0 ? (
              <EmptyState
                title="No jobs yet"
                description="Create your first job posting."
                actionHref="/hr/jobs/new"
                actionLabel="Post a job"
                icon={<FileText className="size-8" />}
              />
            ) : (
              recentJobs.map((j) => (
                <Link
                  key={j.id}
                  href={`/hr/jobs/${j.id}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-border p-3 transition-colors hover:border-foreground/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{j.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {j._count.applications} applicant{j._count.applications === 1 ? "" : "s"} · {timeAgo(j.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={j.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Under review" value={t.underReview} hint={`${t.shortlisted} shortlisted`} href="/hr/pipeline" />
        <StatCard label="Interviews" value={t.interview} hint={`shortlist rate ${analytics.rates.shortlistRate}%`} href="/hr/pipeline" />
        <StatCard label="Rejected" value={t.rejected} href="/hr/pipeline" />
        <StatCard label="Withdrawn" value={t.withdrawn} href="/hr/pipeline" />
      </div>
    </div>
  );
}
