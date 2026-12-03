import { Router } from "express";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile, requireHRCompany } from "@/lib/auth/guards";
import { getHrAnalytics } from "@/services/analytics/service";
import { toCsv } from "@/lib/security/csv";
import { audit } from "@/services/audit";
import type { ScoreBreakdown } from "@/lib/types";
import { authStatus, json } from "../lib/http";

export const exportsRouter = Router();

function csv(res: import("express").Response, filename: string, body: string): void {
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.end(body);
}

// GET /api/candidate/export — the candidate's own data as JSON.
exportsRouter.get("/candidate/export", async (_req, res) => {
  try {
    const { session, candidateId } = await requireCandidateProfile();
    const profile = await prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      include: {
        resumes: {
          select: {
            id: true, originalFilename: true, fileType: true, fileSize: true,
            parsingStatus: true, isDefault: true, createdAt: true,
          },
        },
        applications: {
          include: {
            job: { select: { id: true, title: true, company: { select: { name: true } } } },
            score: true,
            statusHistory: { orderBy: { createdAt: "asc" } },
            interviews: true,
          },
          orderBy: { appliedAt: "desc" },
        },
        savedJobs: { include: { job: { select: { id: true, title: true } } } },
      },
    });
    if (!profile) {
      json(res, 404, { ok: false, error: "Profile not found." });
      return;
    }
    const notifications = await prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    await audit({ actorId: session.userId, action: "data.exported", entityType: "User", entityId: session.userId });
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="hirerank-my-data.json"');
    res.end(JSON.stringify({
      exportedAt: new Date().toISOString(),
      user: { name: session.name, email: session.email, role: session.role },
      profile,
      notifications,
    }));
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: err instanceof Error ? err.message : "Not allowed." });
      return;
    }
    console.error("[api] candidate export:", err);
    json(res, 500, { ok: false, error: "Export failed." });
  }
});

// GET /api/hr/analytics/export?days=30 — CSV for the HR user's own company.
exportsRouter.get("/hr/analytics/export", async (req, res) => {
  try {
    const { session, companyId } = await requireHRCompany();
    const daysParam = Number(req.query.days ?? "30");
    const days = Number.isFinite(daysParam) ? Math.min(365, Math.max(1, daysParam)) : 30;
    const analytics = await getHrAnalytics(companyId, days);

    const headers = ["Metric", "Value"];
    const rows: unknown[][] = [
      ["Period (days)", days],
      ["Total jobs", analytics.totals.jobsTotal],
      ["Published jobs", analytics.totals.jobsPublished],
      ["Draft jobs", analytics.totals.jobsDraft],
      ["Closed jobs", analytics.totals.jobsClosed],
      ["Total applications", analytics.totals.applicationsTotal],
      ["Applications in period", analytics.totals.applicationsLastDays],
      ["Awaiting review (APPLIED)", analytics.totals.awaitingReview],
      ["Under review", analytics.totals.underReview],
      ["Shortlisted", analytics.totals.shortlisted],
      ["Interview stage", analytics.totals.interview],
      ["Hired", analytics.totals.hired],
      ["Rejected", analytics.totals.rejected],
      ["Withdrawn", analytics.totals.withdrawn],
      ["Average match score", analytics.totals.averageScore ?? ""],
      ["Shortlist rate (%)", analytics.rates.shortlistRate],
      ["Interview rate (%)", analytics.rates.interviewRate],
      ["Hire rate (%)", analytics.rates.hireRate],
      [],
      ["Applications per day", ""],
      ...analytics.trend.map((t) => [t.date, t.count]),
      [],
      ["Applications by job", ""],
      ...analytics.byJob.map((j) => [j.title, j.applications]),
      [],
      ["Status distribution", ""],
      ...analytics.statusDistribution.map((s) => [s.status, s.count]),
    ];

    await audit({ actorId: session.userId, action: "analytics.exported", entityType: "Company", entityId: companyId });
    csv(res, "hirerank-analytics.csv", toCsv(headers, rows));
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: err instanceof Error ? err.message : "Not allowed." });
      return;
    }
    console.error("[api] analytics export:", err);
    json(res, 500, { ok: false, error: "Export failed." });
  }
});

// GET /api/hr/jobs/:jobId/applicants/export — CSV for one of the HR user's jobs.
exportsRouter.get("/hr/jobs/:jobId/applicants/export", async (req, res) => {
  try {
    const { session, companyId } = await requireHRCompany();
    const { jobId } = req.params;
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.companyId !== companyId) {
      json(res, 404, { ok: false, error: "Job not found." });
      return;
    }

    const applications = await prisma.application.findMany({
      where: { jobId },
      include: { candidate: { include: { user: true } }, resume: true, score: true },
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

    await audit({
      actorId: session.userId,
      action: "applicants.exported",
      entityType: "Job",
      entityId: jobId,
      metadata: { rows: rows.length },
    });
    const safe = job.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    csv(res, `applicants-${safe}.csv`, toCsv(headers, rows));
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: err instanceof Error ? err.message : "Not allowed." });
      return;
    }
    console.error("[api] applicants export:", err);
    json(res, 500, { ok: false, error: "Export failed." });
  }
});