import Link from "next/link";
import {
  FileText, Briefcase, Send, Bookmark, Eye, Star, CalendarClock, ArrowRight,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { getProfileCompletion } from "@/actions/candidate";
import { getRecommendedJobs } from "@/services/jobs/recommendations";
import { PageHeader, StatCard, StatusBadge, ScoreBadge, EmptyState } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { formatDate, formatSalary, timeAgo } from "@/lib/utils";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function CandidateDashboardPage() {
  const { session, candidateId } = await requireCandidateProfile();

  const [profile, resumes, applications, savedJobs, notifications, completion, recommended] =
    await Promise.all([
      prisma.candidateProfile.findUnique({ where: { id: candidateId } }),
      prisma.resume.findMany({
        where: { candidateId },
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { applications: true } } },
      }),
      prisma.application.findMany({
        where: { candidateId },
        include: { job: { include: { company: true } }, score: true },
        orderBy: { appliedAt: "desc" },
        take: 8,
      }),
      prisma.savedJob.findMany({
        where: { candidateId },
        include: { job: { include: { company: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.notification.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      getProfileCompletion(candidateId),
      getRecommendedJobs(candidateId, 6),
    ]);

  const defaultResume = resumes.find((r) => r.isDefault) ?? resumes[0] ?? null;
  const counts = {
    total: applications.length,
    underReview: applications.filter((a) => a.status === "UNDER_REVIEW" || a.status === "APPLIED").length,
    shortlisted: applications.filter((a) => a.status === "SHORTLISTED").length,
    interview: applications.filter((a) => a.status === "INTERVIEW").length,
    hired: applications.filter((a) => a.status === "HIRED").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session.name.split(" ")[0]}`}
        description="Here's what's happening with your job search."
      />

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm"><Link href="/candidate/resumes"><FileText /> Upload resume</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/candidate/profile"><Send /> Complete profile</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/candidate/jobs"><Briefcase /> Explore jobs</Link></Button>
        <Button asChild size="sm" variant="outline"><Link href="/candidate/applications"><Eye /> View applications</Link></Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Profile completion" value={`${completion}%`} href="/candidate/profile" />
        <StatCard
          label="Resume status"
          value={defaultResume ? (defaultResume.parsingStatus === "COMPLETED" ? "Parsed" : "Not parsed") : "None"}
          hint={defaultResume ? defaultResume.originalFilename : "Upload a resume to get started"}
          href="/candidate/resumes"
        />
        <StatCard label="Applications" value={counts.total} href="/candidate/applications" />
        <StatCard label="In interviews" value={counts.interview} hint={`${counts.shortlisted} shortlisted · ${counts.hired} hired`} href="/candidate/applications" />
      </div>

      {/* Profile completion */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Profile completion</CardTitle>
          <CardDescription>
            A complete profile helps the recommendation engine find better matches.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Progress value={completion} className="h-2.5 flex-1" />
            <span className="text-sm font-semibold tabular-nums">{completion}%</span>
          </div>
          {completion < 100 && (
            <p className="mt-2 text-xs text-muted-foreground">
              <Link href="/candidate/profile" className="underline">Finish your profile</Link> to unlock better recommendations.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recommended jobs */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2"><Star className="size-4" /> Recommended for you</CardTitle>
              <CardDescription>Based on your skills and preferences.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild><Link href="/candidate/jobs">View all <ArrowRight className="size-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommended.length === 0 ? (
              <EmptyState
                title="No recommendations yet"
                description="Add skills and preferences to your profile, then recommendations will appear here."
                actionHref="/candidate/profile"
                actionLabel="Complete profile"
              />
            ) : (
              recommended.map((job) => (
                <Link
                  key={job.id}
                  href={`/candidate/jobs/${job.id}`}
                  className="block rounded-md border border-border p-3 transition-colors hover:border-foreground/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{job.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {job.company.name} · {job.location ?? job.workplaceType} · {formatSalary(job.salaryVisible ? job.salaryMin : null, job.salaryVisible ? job.salaryMax : null, job.currency)}
                      </p>
                    </div>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium tabular-nums">
                      {job.matchScore}% match
                    </span>
                  </div>
                  {job.matchReasons.length > 0 && (
                    <p className="mt-1 text-[11px] text-muted-foreground">{job.matchReasons[0]}</p>
                  )}
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent applications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2"><Send className="size-4" /> Recent applications</CardTitle>
              <CardDescription>Your latest applications and their status.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild><Link href="/candidate/applications">View all <ArrowRight className="size-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {applications.length === 0 ? (
              <EmptyState
                title="No applications yet"
                description="Browse open roles and apply with your resume."
                actionHref="/candidate/jobs"
                actionLabel="Find jobs"
              />
            ) : (
              applications.slice(0, 5).map((a) => (
                <Link
                  key={a.id}
                  href={`/candidate/applications/${a.id}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-border p-3 transition-colors hover:border-foreground/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.job.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.job.company.name} · applied {timeAgo(a.appliedAt)}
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
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Saved jobs */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2"><Bookmark className="size-4" /> Saved jobs</CardTitle>
              <CardDescription>Roles you bookmarked.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild><Link href="/candidate/saved-jobs">View all <ArrowRight className="size-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {savedJobs.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No saved jobs yet.</p>
            ) : (
              savedJobs.map((s) => (
                <Link
                  key={s.id}
                  href={`/candidate/jobs/${s.jobId}`}
                  className="flex items-center justify-between rounded-md border border-border p-3 text-sm hover:border-foreground/25"
                >
                  <span className="truncate font-medium">{s.job.title}</span>
                  <span className="text-xs text-muted-foreground">{s.job.company.name}</span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2"><CalendarClock className="size-4" /> Recent notifications</CardTitle>
              <CardDescription>Status updates on your applications.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild><Link href="/candidate/notifications">View all <ArrowRight className="size-3.5" /></Link></Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{n.title}</p>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-primary" aria-label="unread" />}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{formatDate(n.createdAt)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
