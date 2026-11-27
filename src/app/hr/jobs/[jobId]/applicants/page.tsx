import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, Users } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader, EmptyState, statusLabel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { ApplicantsTable, type ApplicantRow } from "@/components/hr/applicants-table";
import { APPLICATION_STATUSES } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata = { title: "Applicants" };
export const dynamic = "force-dynamic";

type SortKey = "score_desc" | "score_asc" | "date_desc" | "date_asc" | "name_asc";

export default async function ApplicantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ jobId: string }>;
  searchParams: Promise<{ sort?: string; status?: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const { jobId } = await params;
  const sp = await searchParams;

  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.companyId !== companyId) notFound();

  const sort = (["score_desc", "score_asc", "date_desc", "date_asc", "name_asc"] as const).includes(sp.sort as SortKey)
    ? (sp.sort as SortKey)
    : "score_desc";
  const statusFilter =
    sp.status && (APPLICATION_STATUSES as readonly string[]).includes(sp.status) ? sp.status : undefined;

  const applications = await prisma.application.findMany({
    where: { jobId, ...(statusFilter ? { status: statusFilter } : {}) },
    include: {
      candidate: { include: { user: true } },
      resume: true,
      score: true,
    },
  });

  // Sort in memory so null scores behave predictably.
  const rows: ApplicantRow[] = applications
    .map((a) => ({
      id: a.id,
      candidateName: a.candidate.user.name,
      candidateEmail: a.candidate.user.email,
      appliedAt: a.appliedAt.toISOString(),
      status: a.status,
      score: a.score?.overallScore ?? null,
      confidence: a.score?.confidence ?? null,
      resumeFilename: a.resume.originalFilename,
      parsingStatus: a.resume.parsingStatus,
      _name: a.candidate.user.name.toLowerCase(),
      _date: a.appliedAt.getTime(),
    }))
    .sort((a, b) => {
      switch (sort) {
        case "score_asc":
          return (a.score ?? -1) - (b.score ?? -1);
        case "date_desc":
          return b._date - a._date;
        case "date_asc":
          return a._date - b._date;
        case "name_asc":
          return a._name.localeCompare(b._name);
        case "score_desc":
        default:
          return (b.score ?? -1) - (a.score ?? -1);
      }
    })
    .map(({ _name, _date, ...r }) => r);

  const baseQuery = new URLSearchParams();
  baseQuery.set("sort", sort);
  if (statusFilter) baseQuery.set("status", statusFilter);

  const sortLink = (s: SortKey) => {
    const q = new URLSearchParams(baseQuery);
    q.set("sort", s);
    return `?${q.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href={`/hr/jobs/${jobId}`}><ArrowLeft className="size-4" /> {job.title}</Link>
        </Button>
      </div>

      <PageHeader
        title={`Applicants — ${job.title}`}
        description={`${rows.length} applicant${rows.length === 1 ? "" : "s"}${statusFilter ? ` with status ${statusLabel(statusFilter)}` : ""}. Scores are explainable decision support.`}
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/hr/jobs/${job.id}/applicants/export`} download>
              <Download className="size-3.5" /> Export CSV
            </a>
          </Button>
        }
      />

      {/* Controls: status filter + sort */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Link
            href={`?${new URLSearchParams({ ...(statusFilter ? { status: statusFilter } : {}), sort }).toString()}`}
            className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium", !statusFilter ? "bg-primary text-primary-foreground" : "border border-border hover:bg-accent")}
          >
            All
          </Link>
          {APPLICATION_STATUSES.map((s) => (
            <Link
              key={s}
              href={`?${new URLSearchParams({ status: s, sort }).toString()}`}
              className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium", statusFilter === s ? "bg-primary text-primary-foreground" : "border border-border hover:bg-accent")}
            >
              {statusLabel(s)}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground">Sort:</span>
          {(
            [
              ["score_desc", "Score ↓"],
              ["score_asc", "Score ↑"],
              ["date_desc", "Newest"],
              ["date_asc", "Oldest"],
              ["name_asc", "Name"],
            ] as [SortKey, string][]
          ).map(([key, label]) => (
            <Link
              key={key}
              href={sortLink(key)}
              className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium", sort === key ? "bg-secondary text-secondary-foreground" : "border border-border hover:bg-accent")}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No applicants yet"
          description={job.status === "PUBLISHED" ? "Share the job posting — applications will appear here." : "Publish this job to start receiving applications."}
          icon={<Users className="size-8" />}
        />
      ) : (
        <ApplicantsTable jobId={jobId} rows={rows} baseQuery={baseQuery.toString()} />
      )}
    </div>
  );
}
