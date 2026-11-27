import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany, AuthError } from "@/lib/auth/guards";
import { toCsv } from "@/lib/security/csv";
import { audit } from "@/services/audit";
import type { ScoreBreakdown } from "@/lib/types";

// CSV export of applicants for one of the HR user's own jobs.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jobId: string }> },
) {
  try {
    const { session, companyId } = await requireHRCompany();
    const { jobId } = await params;
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.companyId !== companyId) {
      return NextResponse.json({ ok: false, error: "Job not found." }, { status: 404 });
    }

    const applications = await prisma.application.findMany({
      where: { jobId },
      include: {
        candidate: { include: { user: true } },
        resume: true,
        score: true,
      },
      orderBy: { appliedAt: "desc" },
    });

    const headers = [
      "Application ID", "Candidate", "Email", "Applied At", "Status", "Match Score",
      "Confidence", "Method", "Methodology", "Matched Skills", "Missing Required Skills",
      "Years of Experience (resume)", "Resume File", "Resume Parsing", "Cover Letter",
    ];
    const rows = applications.map((a) => {
      const parsed = a.resume.parsedData as { yearsOfExperience?: number | null } | null;
      const breakdown = a.score?.breakdown as ScoreBreakdown | null;
      return [
        a.id,
        a.candidate.user.name,
        a.candidate.user.email,
        a.appliedAt.toISOString(),
        a.status,
        a.score?.overallScore ?? "",
        a.score?.confidence ?? "",
        a.score?.method ?? "",
        a.score?.methodologyVersion ?? "",
        (a.score?.matchedSkills as string[] | undefined)?.join("; ") ?? "",
        (a.score?.missingSkills as string[] | undefined)?.join("; ") ?? "",
        parsed?.yearsOfExperience ?? "",
        a.resume.originalFilename,
        a.resume.parsingStatus,
        a.coverLetter ?? "",
        breakdown ? `req ${breakdown.requiredSkills.score}/${breakdown.requiredSkills.max}` : "",
      ];
    });

    const csv = toCsv(headers, rows);
    await audit({ actorId: session.userId, action: "applicants.exported", entityType: "Job", entityId: jobId, metadata: { rows: rows.length } });
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="applicants-${job.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.code === "UNAUTHENTICATED" ? 401 : 403 });
    }
    console.error("[api] applicants export:", err);
    return NextResponse.json({ ok: false, error: "Export failed." }, { status: 500 });
  }
}
