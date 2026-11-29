import Link from "next/link";
import { Download, FileText, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { env } from "@/lib/env";
import { PageHeader, EmptyState, StatusBadge } from "@/components/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResumeUploader } from "@/components/resumes/resume-uploader";
import { ResumeActions } from "@/components/resumes/resume-actions";
import { ResumeCorrections } from "@/components/resumes/resume-corrections";
import { AtsAuditPanel } from "@/components/candidate/ats-audit-panel";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { ParsedResume } from "@/lib/types";

export const metadata = { title: "Resumes" };
export const dynamic = "force-dynamic";

export default async function ResumesPage({
  searchParams,
}: {
  searchParams: Promise<{ resume?: string }>;
}) {
  const { candidateId } = await requireCandidateProfile();
  const { resume: selectedId } = await searchParams;

  const resumes = await prisma.resume.findMany({
    where: { candidateId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { applications: true } } },
  });

  const selected = resumes.find((r) => r.id === selectedId) ?? null;
  const selectedParsed = selected?.parsedData as unknown as ParsedResume | null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resumes"
        description="Upload PDF or DOCX resumes. We extract skills, experience and more — you can correct the extraction."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload a resume</CardTitle>
          <CardDescription>Your first resume becomes the default used for applications.</CardDescription>
        </CardHeader>
        <CardContent>
          <ResumeUploader maxMb={env.maxResumeSizeMb()} />
        </CardContent>
      </Card>

      {resumes.length === 0 ? (
        <EmptyState
          title="No resumes yet"
          description="Upload your first resume to apply to jobs with one click."
          icon={<FileText className="size-8" />}
        />
      ) : (
        <div className="space-y-4">
          {resumes.map((resume) => {
            const parsed = resume.parsedData as unknown as ParsedResume | null;
            const isSelected = selected?.id === resume.id;
            return (
              <Card key={resume.id} className={isSelected ? "border-primary" : undefined}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 text-muted-foreground" />
                      <CardTitle className="text-base">{resume.originalFilename}</CardTitle>
                      {resume.isDefault && <Badge variant="info">Default</Badge>}
                      <StatusBadge status={resume.parsingStatus} />
                    </div>
                    <ResumeActions
                      resumeId={resume.id}
                      isDefault={resume.isDefault}
                      usedInApplications={resume._count.applications}
                    />
                  </div>
                  <CardDescription>
                    {(resume.fileType ?? "").toUpperCase()} · {(resume.fileSize / 1024).toFixed(1)} KB · uploaded {formatDate(resume.createdAt)}
                    {resume._count.applications > 0 && ` · used in ${resume._count.applications} application(s)`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/api/resumes/${resume.id}/download`}><Download className="size-3.5" /> Download</a>
                    </Button>
                    <Button variant={isSelected ? "default" : "outline"} size="sm" asChild>
                      <Link href={isSelected ? "/candidate/resumes" : `/candidate/resumes?resume=${resume.id}`}>
                        {isSelected ? "Hide extracted data" : "View extracted data"}
                      </Link>
                    </Button>
                  </div>

                  {resume.parsingStatus === "FAILED" && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                      <div>
                        <p className="font-medium">Automatic parsing failed</p>
                        <p className="text-xs">{resume.parsingError ?? "The file could not be read."}</p>
                        <p className="mt-1 text-xs">You can still use this resume for applications; recruiters will review it manually.</p>
                      </div>
                    </div>
                  )}

                  {resume.parsingStatus === "COMPLETED" && parsed && isSelected && (
                    <div className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
                      <AtsAuditPanel resumeId={resume.id} filename={resume.originalFilename} />
                      {parsed.unknownFields.length > 0 && (
                        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                          Could not determine: {parsed.unknownFields.join(", ")}. Fill them in below — it improves your match scores.
                        </div>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <Info label="Name" value={parsed.name} />
                        <Info label="Email" value={parsed.email} />
                        <Info label="Phone" value={parsed.phone} />
                        <Info label="Location" value={parsed.location} />
                        <Info label="Years of experience" value={parsed.yearsOfExperience?.toString()} />
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Skills</p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {parsed.skills.length === 0 ? (
                              <span className="text-xs text-muted-foreground">None detected</span>
                            ) : (
                              parsed.skills.slice(0, 20).map((s) => (
                                <Badge key={s} variant="secondary">{s}</Badge>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                      {parsed.experience.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Experience</p>
                          <ul className="mt-1 space-y-1 text-sm">
                            {parsed.experience.slice(0, 6).map((e, i) => (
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
                      {parsed.education.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Education</p>
                          <ul className="mt-1 space-y-1 text-sm">
                            {parsed.education.slice(0, 5).map((e, i) => (
                              <li key={i}><span className="font-medium">{e.degree}</span>{e.institution && <span className="text-muted-foreground"> · {e.institution}</span>}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {parsed.projects.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Projects</p>
                          <ul className="mt-1 space-y-1 text-sm">
                            {parsed.projects.slice(0, 5).map((p, i) => (
                              <li key={i}><span className="font-medium">{p.name}</span></li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div>
                        <p className="mb-2 text-xs font-medium text-muted-foreground">Correct the extracted information</p>
                        <ResumeCorrections resumeId={resume.id} parsed={parsed} />
                      </div>
                      <details className="text-xs text-muted-foreground">
                        <summary className="cursor-pointer font-medium">Raw extracted text</summary>
                        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 nice-scroll">
                          {resume.extractedText?.slice(0, 4000) ?? ""}
                        </pre>
                      </details>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm">{value || <span className="text-muted-foreground italic">unknown</span>}</p>
    </div>
  );
}
