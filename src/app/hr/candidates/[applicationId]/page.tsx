import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import {
  PageHeader, StatusBadge, ScoreBadge, ScoreBreakdownBars, statusLabel,
} from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  StatusChanger, RescoreButton, NotesManager, InterviewScheduler, InterviewFeedbackForm, type NoteItem,
} from "@/components/hr/candidate-actions";
import { AiToolsPanel } from "@/components/hr/ai-tools-panel";
import { formatDateTime, timeAgo } from "@/lib/utils";
import type { EvidenceItem, ParsedResume, ScoreBreakdown } from "@/lib/types";

export const metadata = { title: "Candidate" };
export const dynamic = "force-dynamic";

export default async function HrCandidateDetailPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { session, companyId } = await requireHRCompany();
  const { applicationId } = await params;

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: true,
      candidate: { include: { user: true } },
      resume: true,
      score: true,
      notes: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "desc" }, take: 30 },
      interviews: { orderBy: { scheduledAt: "asc" } },
    },
  });
  // Company scoping: only applications to this company's jobs are visible.
  if (!application || application.job.companyId !== companyId) notFound();

  const parsed = application.resume.parsedData as unknown as ParsedResume | null;
  const breakdown = application.score?.breakdown as ScoreBreakdown | null;
  const evidence = (application.score?.evidence as EvidenceItem[] | undefined) ?? [];
  const matchedSkills = (application.score?.matchedSkills as string[] | undefined) ?? [];
  const missingSkills = (application.score?.missingSkills as string[] | undefined) ?? [];

  const noteAuthors = await prisma.user.findMany({
    where: { id: { in: application.notes.map((n) => n.authorId) } },
    select: { id: true, name: true },
  });
  const authorNames = new Map(noteAuthors.map((u) => [u.id, u.name]));
  const notes: NoteItem[] = application.notes.map((n) => ({
    id: n.id,
    content: n.content,
    authorName: authorNames.get(n.authorId) ?? "Unknown",
    authorId: n.authorId,
    createdAt: n.createdAt.toISOString(),
    canManage: n.authorId === session.userId,
  }));

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href={`/hr/jobs/${application.jobId}/applicants`}><ArrowLeft className="size-4" /> Applicants for {application.job.title}</Link>
        </Button>
      </div>

      <PageHeader
        title={application.candidate.user.name}
        description={`${application.job.title} · applied ${timeAgo(application.appliedAt)} · ${application.candidate.user.email}`}
        actions={
          <div className="flex items-center gap-2">
            <ScoreBadge score={application.score?.overallScore ?? null} />
            <StatusBadge status={application.status} />
            <RescoreButton applicationId={application.id} />
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Left: score + resume */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Explainable match score</CardTitle>
              <CardDescription>
                {application.score
                  ? `Methodology “${application.score.methodologyVersion}” · engine: ${application.score.method} · confidence ${statusLabel(application.score.confidence)} · scored ${formatDateTime(application.score.scoredAt)}. Every point is traceable to the criteria below.`
                  : "Not scored yet — the resume may not have been parsed successfully."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {breakdown ? (
                <div className="space-y-5">
                  <ScoreBreakdownBars breakdown={breakdown} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Matched skills</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {matchedSkills.length === 0 ? <span className="text-xs text-muted-foreground">None</span> : matchedSkills.map((s) => <Badge key={s} variant="success">{s}</Badge>)}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Missing required skills</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {missingSkills.length === 0 ? <span className="text-xs text-muted-foreground">None</span> : missingSkills.map((s) => <Badge key={s} variant="destructive">{s}</Badge>)}
                      </div>
                    </div>
                  </div>
                  {evidence.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Evidence snippets (verbatim from the resume)</p>
                      <ul className="mt-2 space-y-2">
                        {evidence.slice(0, 15).map((e, i) => (
                          <li key={i} className="rounded-md border border-border bg-muted/30 p-2 text-xs">
                            <span className="font-medium">{e.skill}</span>{" "}
                            <Badge variant={e.status === "demonstrated" ? "success" : "secondary"} className="ml-1">
                              {e.status === "demonstrated" ? "demonstrated" : "mentioned"}
                            </Badge>
                            {e.snippet && <p className="mt-1 italic text-muted-foreground">{e.snippet}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No score available.</p>
              )}
            </CardContent>
          </Card>

          <AiToolsPanel applicationId={application.id} candidateName={application.candidate.user.name} />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Parsed resume</CardTitle>
              <CardDescription>Extracted from {application.resume.originalFilename} ({application.resume.fileType.toUpperCase()}, parsing: {statusLabel(application.resume.parsingStatus)})</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {parsed ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
                    <Info icon={<Mail className="size-3.5" />} label="Email" value={parsed.email} />
                    <Info icon={<Phone className="size-3.5" />} label="Phone" value={parsed.phone} />
                    <Info icon={<MapPin className="size-3.5" />} label="Location" value={parsed.location} />
                    <Info label="Years of exp." value={parsed.yearsOfExperience?.toString()} />
                  </div>
                  {parsed.summary && <p className="text-sm text-muted-foreground">{parsed.summary}</p>}
                  {parsed.skills.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Skills</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {parsed.skills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
                      </div>
                    </div>
                  )}
                  {parsed.experience.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Experience</p>
                      <ul className="mt-1 space-y-1 text-sm">
                        {parsed.experience.slice(0, 8).map((e, i) => (
                          <li key={i}>
                            <span className="font-medium">{e.title}</span>
                            {e.company && <span className="text-muted-foreground"> · {e.company}</span>}
                            {(e.startDate || e.endDate) && (
                              <span className="text-xs text-muted-foreground"> ({e.startDate ?? "?"} – {e.endDate ?? "present"})</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {parsed.projects.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Projects</p>
                      <ul className="mt-1 space-y-1 text-sm">
                        {parsed.projects.slice(0, 6).map((p, i) => (
                          <li key={i}>
                            <span className="font-medium">{p.name}</span>
                            {p.technologies.length > 0 && <span className="text-xs text-muted-foreground"> ({p.technologies.join(", ")})</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {parsed.unknownFields.length > 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Parser could not determine: {parsed.unknownFields.join(", ")}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No structured data extracted from this resume.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <a href={`/api/resumes/${application.resume.id}/download`}>
                    <Download className="size-3.5" /> Download resume
                  </a>
                </Button>
                {application.coverLetter && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-sm font-medium">Cover letter</summary>
                    <p className="mt-2 whitespace-pre-wrap rounded-md border border-border bg-muted/30 p-3 text-sm">{application.coverLetter}</p>
                  </details>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Interviews</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {application.interviews.length === 0 && (
                <p className="text-sm text-muted-foreground">No interviews scheduled yet.</p>
              )}
              {application.interviews.map((iv) => (
                <div key={iv.id} className="rounded-md border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{formatDateTime(iv.scheduledAt)}</p>
                    <StatusBadge status={iv.status} />
                  </div>
                  {iv.locationOrLink && <p className="mt-1 text-xs text-muted-foreground">{iv.locationOrLink}</p>}
                  {iv.notes && <p className="mt-1 text-xs text-muted-foreground">{iv.notes}</p>}
                  {iv.feedback && <p className="mt-2 rounded bg-muted/50 p-2 text-xs">Feedback: {iv.feedback}</p>}
                  <InterviewFeedbackForm
                    interviewId={iv.id}
                    initialFeedback={iv.feedback ?? ""}
                    initialStatus={iv.status}
                  />
                </div>
              ))}
              <div className="border-t border-border pt-3">
                <InterviewScheduler applicationId={application.id} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: pipeline actions */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pipeline</CardTitle>
              <CardDescription>Move the candidate through the hiring stages. The candidate is notified of every change.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <StatusChanger applicationId={application.id} currentStatus={application.status} />
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">History</p>
                <ol className="space-y-2">
                  {application.statusHistory.map((h) => (
                    <li key={h.id} className="text-xs">
                      <p>
                        {h.previousStatus ? `${statusLabel(h.previousStatus)} → ` : ""}
                        <StatusBadge status={h.newStatus} />
                      </p>
                      {h.note && <p className="mt-0.5 text-muted-foreground">{h.note}</p>}
                      <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDateTime(h.createdAt)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Private notes</CardTitle></CardHeader>
            <CardContent>
              <NotesManager applicationId={application.id} notes={notes} />
            </CardContent>
          </Card>

          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <p>
              This score only reflects skills, experience, role-relevant keywords and project evidence found in the
              resume. It never considers personal characteristics. Always make the final decision yourself.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon && <span className="text-muted-foreground">{icon}</span>}
      <div>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="truncate">{value || <span className="italic text-muted-foreground">unknown</span>}</p>
      </div>
    </div>
  );
}
