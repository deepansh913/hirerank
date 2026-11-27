import Link from "next/link";
import { Briefcase, MapPin, Building2, Search, Bookmark, BookmarkCheck } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { getRecommendedJobs } from "@/services/jobs/recommendations";
import { PageHeader, EmptyState, StatusBadge } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { formatDate, formatSalary, timeAgo } from "@/lib/utils";
import { EMPLOYMENT_TYPES, WORKPLACE_TYPES, EXPERIENCE_LEVELS } from "@/lib/types";
import { statusLabel } from "@/components/shared";

export const metadata = { title: "Find Jobs" };
export const dynamic = "force-dynamic";

interface SearchParams {
  q?: string;
  location?: string;
  employmentType?: string;
  workplaceType?: string;
  experienceLevel?: string;
  salaryMin?: string;
  saved?: string;
}

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { candidateId } = await requireCandidateProfile();
  const sp = await searchParams;

  const q = (sp.q ?? "").trim();
  const where = {
    status: "PUBLISHED",
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
            { description: { contains: q } },
            { department: { contains: q } },
            { location: { contains: q } },
            { company: { name: { contains: q } } },
          ],
        }
      : {}),
    ...(sp.location ? { location: { contains: sp.location.trim() } } : {}),
    ...(sp.employmentType && (EMPLOYMENT_TYPES as readonly string[]).includes(sp.employmentType)
      ? { employmentType: sp.employmentType }
      : {}),
    ...(sp.workplaceType && (WORKPLACE_TYPES as readonly string[]).includes(sp.workplaceType)
      ? { workplaceType: sp.workplaceType }
      : {}),
    ...(sp.experienceLevel && (EXPERIENCE_LEVELS as readonly string[]).includes(sp.experienceLevel)
      ? { experienceLevel: sp.experienceLevel }
      : {}),
    ...(sp.salaryMin && Number(sp.salaryMin) > 0 ? { salaryMax: { gte: Number(sp.salaryMin) } } : {}),
  };

  const [jobs, savedJobs, applications, recommended] = await Promise.all([
    prisma.job.findMany({
      where,
      include: { company: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.savedJob.findMany({ where: { candidateId }, select: { jobId: true } }),
    prisma.application.findMany({
      where: { candidateId },
      select: { jobId: true, status: true },
    }),
    getRecommendedJobs(candidateId, 200),
  ]);

  const savedIds = new Set(savedJobs.map((s) => s.jobId));
  const appliedMap = new Map(applications.map((a) => [a.jobId, a.status]));
  const matchMap = new Map(recommended.map((r) => [r.id, r.matchScore]));

  const list = sp.saved === "1" ? jobs.filter((j) => savedIds.has(j.id)) : jobs;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find jobs"
        description="Open roles from companies on HireRank. Match % is a recommendation hint based on your profile — not a hiring decision."
      />

      {/* Filters — plain GET form, server-side filtering */}
      <Card>
        <CardContent className="p-4">
          <form method="get" className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
            <div className="space-y-1 lg:col-span-2">
              <Label htmlFor="q">Search</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="q" name="q" defaultValue={q} placeholder="Title, skill, company…" className="pl-8" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="location">Location</Label>
              <Input id="location" name="location" defaultValue={sp.location ?? ""} placeholder="Bengaluru" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="employmentType">Type</Label>
              <Select id="employmentType" name="employmentType" defaultValue={sp.employmentType ?? ""}>
                <option value="">Any</option>
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{statusLabel(t)}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="workplaceType">Workplace</Label>
              <Select id="workplaceType" name="workplaceType" defaultValue={sp.workplaceType ?? ""}>
                <option value="">Any</option>
                {WORKPLACE_TYPES.map((t) => (
                  <option key={t} value={t}>{statusLabel(t)}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="experienceLevel">Level</Label>
              <Select id="experienceLevel" name="experienceLevel" defaultValue={sp.experienceLevel ?? ""}>
                <option value="">Any</option>
                {EXPERIENCE_LEVELS.map((t) => (
                  <option key={t} value={t}>{statusLabel(t)}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="salaryMin">Min salary</Label>
              <Input id="salaryMin" name="salaryMin" type="number" min={0} defaultValue={sp.salaryMin ?? ""} placeholder="120000" />
            </div>
            <div className="flex items-end gap-2 lg:col-span-6">
              <Button type="submit"><Search className="size-4" /> Apply filters</Button>
              <Button type="submit" variant="outline" name="saved" value={sp.saved === "1" ? "" : "1"}>
                {sp.saved === "1" ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
                {sp.saved === "1" ? "Showing saved only — show all" : "Saved only"}
              </Button>
              <Button variant="ghost" asChild>
                <Link href="/candidate/jobs">Reset</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        {list.length} open role{list.length === 1 ? "" : "s"}
        {q && <> matching “{q}”</>}
      </p>

      {list.length === 0 ? (
        <EmptyState
          title="No jobs found"
          description="Try removing some filters, or check back later — new roles are posted every day."
          icon={<Briefcase className="size-8" />}
        />
      ) : (
        <div className="space-y-3">
          {list.map((job) => {
            const applied = appliedMap.get(job.id);
            const match = matchMap.get(job.id);
            return (
              <Link
                key={job.id}
                href={`/candidate/jobs/${job.id}`}
                className="block rounded-lg border border-border bg-card p-4 shadow-sm transition-colors hover:border-foreground/25"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-base font-semibold">{job.title}</h2>
                      {savedIds.has(job.id) && <BookmarkCheck className="size-4 shrink-0 text-primary" />}
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Building2 className="size-3.5" /> {job.company.name}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {job.location ?? statusLabel(job.workplaceType)}</span>
                      <span>{statusLabel(job.employmentType)}</span>
                      <span>{statusLabel(job.experienceLevel)} level</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatSalary(job.salaryVisible ? job.salaryMin : null, job.salaryVisible ? job.salaryMax : null, job.currency)}
                      {" · "}
                      posted {timeAgo(job.createdAt)}
                      {job.deadline && <> · apply by {formatDate(job.deadline)}</>}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {match != null && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium tabular-nums">
                        {match}% match
                      </span>
                    )}
                    {applied ? (
                      <StatusBadge status={applied} />
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        Open
                      </span>
                    )}
                  </div>
                </div>
                {Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(job.requiredSkills as string[]).slice(0, 8).map((s) => (
                      <span key={s} className="rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[11px] text-muted-foreground">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
