import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import {
  PageHeader, StatusBadge, ScoreBadge, ScoreBreakdownBars, statusLabel,
} from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WithdrawButton } from "@/components/candidate/withdraw-button";
import { formatDate, formatDateTime, timeAgo } from "@/lib/utils";
import { STATUS_TRANSITIONS, type EvidenceItem, type ScoreBreakdown } from "@/lib/types";

export const metadata = { title: "Application" };
export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const { candidateId } = await requireCandidateProfile();
  const { applicationId } = await params;

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      job: { include: { company: true } },
      resume: true,
      score: true,
      statusHistory: { orderBy: { createdAt: "asc" }, include: { } },
      interviews: { orderBy: { scheduledAt: "asc" } },
    },
  });
  if (!application || application.candidateId !== candidateId) notFound();

  const breakdown = application.score?.breakdown as ScoreBreakdown | null;
  const evidence = (application.score?.evidence as EvidenceItem[] | undefined) ?? [];
  const matchedSkills = (application.score?.matchedSkills as string[] | undefined) ?? [];
  const missingSkills = (application.score?.missingSkills as string[] | undefined) ?? [];
  const canWithdraw = (STATUS_TRANSITIONS[application.status as keyof typeof STATUS_TRANSITIONS] ?? []).includes("WITHDRAWN");

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/candidate/applications"><ArrowLeft className="size-4" /> All applications</Link>
        </Button>
      </div>

      <PageHeader
        title={application.job.title}
        description={`${application.job.company.name} · applied ${timeAgo(application.appliedAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <ScoreBadge score={application.score?.overallScore ?? null} />
            <StatusBadge status={application.status} />
            {canWithdraw && <WithdrawButton applicationId={application.id} />}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Explainable score */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Match score breakdown</CardTitle>
              <CardDescription>
                {application.score
                  ? `Automatic, explainable score computed by methodology “${application.score.methodologyVersion}” (${application.score.method} engine), confidence ${statusLabel(application.score.confidence)}. This is decision support — the employer makes the final decision.`
                  : "This application has not been scored yet (the resume may not have been parsed)."}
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
                        {matchedSkills.length === 0 ? (
                          <span className="text-xs text-muted-foreground">None</span>
                        ) : (
                          matchedSkills.map((s) => <Badge key={s} variant="success">{s}</Badge>)
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Missing required skills</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {missingSkills.length === 0 ? (
                          <span className="text-xs text-muted-foreground">None — all required skills found</span>
                        ) : (
                          missingSkills.map((s) => <Badge key={s} variant="destructive">{s}</Badge>)
                        )}
                      </div>
                    </div>
                  </div>
                  {evidence.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Evidence from your resume</p>
                      <ul className="mt-2 space-y-2">
                        {evidence.slice(0, 12).map((e, i) => (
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
                <p className="text-sm text-muted-foreground">No score available for this application.</p>
              )}
            </CardContent>
          </Card>

          {/* Cover letter */}
          {application.coverLetter && (
            <Card>
              <CardHeader><CardTitle className="text-base">Your cover letter</CardTitle></CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{application.coverLetter}</p>
              </CardContent>
            </Card>
          )}

          {/* Interviews */}
          {application.interviews.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Interviews</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {application.interviews.map((iv) => (
                  <div key={iv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
                    <div>
                      <p className="font-medium">{formatDateTime(iv.scheduledAt)}</p>
                      {iv.locationOrLink && <p className="text-xs text-muted-foreground">{iv.locationOrLink}</p>}
                      {iv.notes && <p className="mt-1 text-xs text-muted-foreground">{iv.notes}</p>}
                    </div>
                    <StatusBadge status={iv.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Resume used</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="flex items-center gap-2">
                <FileText className="size-4 text-muted-foreground" />
                <span className="truncate">{application.resume.originalFilename}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {application.resume.fileType.toUpperCase()} · parsing: {statusLabel(application.resume.parsingStatus)}
              </p>
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/resumes/${application.resume.id}/download`}>
                  <Download className="size-3.5" /> Download
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Status history</CardTitle></CardHeader>
            <CardContent>
              <ol className="space-y-3">
                {application.statusHistory.map((h) => (
                  <li key={h.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <div>
                      <p>
                        {h.previousStatus ? `${statusLabel(h.previousStatus)} → ` : ""}
                        <StatusBadge status={h.newStatus} />
                      </p>
                      {h.note && <p className="mt-0.5 text-xs text-muted-foreground">{h.note}</p>}
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDateTime(h.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <div className="flex items-start gap-2 rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <p>
              Scores only use skills, experience, role-relevant keywords and project evidence from your resume — never
              personal characteristics. You can withdraw an application at any time before a final decision.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
