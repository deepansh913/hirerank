// HR analytics over real database records. Percentages guard against
// zero denominators (never return NaN/Infinity).

import { prisma } from "@/lib/db/prisma";

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

export async function getHrAnalytics(companyId: string, days = 30) {
  const since = new Date(Date.now() - days * 86400000);

  const jobs = await prisma.job.findMany({
    where: { companyId },
    include: { _count: { select: { applications: true } } },
  });
  const applications = await prisma.application.findMany({
    where: { job: { companyId } },
    include: { job: { select: { id: true, title: true } }, score: true },
  });

  const byStatus: Record<string, number> = {};
  for (const a of applications) byStatus[a.status] = (byStatus[a.status] ?? 0) + 1;

  const sinceApps = applications.filter((a) => new Date(a.appliedAt) >= since);
  const perDay = new Map<string, number>();
  for (const a of sinceApps) {
    const key = new Date(a.appliedAt).toISOString().slice(0, 10);
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  const trend = [...perDay.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const byJob = jobs
    .map((j) => ({ jobId: j.id, title: j.title, applications: j._count.applications }))
    .sort((a, b) => b.applications - a.applications)
    .slice(0, 10);

  const total = applications.length;
  const avgScore =
    applications.filter((a) => a.score).length > 0
      ? Math.round(
          (applications.reduce((s, a) => s + (a.score?.overallScore ?? 0), 0) /
            applications.filter((a) => a.score).length) * 10,
        ) / 10
      : null;

  return {
    totals: {
      jobsTotal: jobs.length,
      jobsPublished: jobs.filter((j) => j.status === "PUBLISHED").length,
      jobsDraft: jobs.filter((j) => j.status === "DRAFT").length,
      jobsClosed: jobs.filter((j) => j.status === "CLOSED").length,
      applicationsTotal: total,
      awaitingReview: byStatus["APPLIED"] ?? 0,
      underReview: byStatus["UNDER_REVIEW"] ?? 0,
      shortlisted: byStatus["SHORTLISTED"] ?? 0,
      interview: byStatus["INTERVIEW"] ?? 0,
      hired: byStatus["HIRED"] ?? 0,
      rejected: byStatus["REJECTED"] ?? 0,
      withdrawn: byStatus["WITHDRAWN"] ?? 0,
      applicationsLastDays: sinceApps.length,
      averageScore: avgScore,
    },
    funnel: {
      applied: byStatus["APPLIED"] ?? 0,
      underReview: byStatus["UNDER_REVIEW"] ?? 0,
      shortlisted: byStatus["SHORTLISTED"] ?? 0,
      interview: byStatus["INTERVIEW"] ?? 0,
      hired: byStatus["HIRED"] ?? 0,
      rejected: byStatus["REJECTED"] ?? 0,
    },
    rates: {
      shortlistRate: pct((byStatus["SHORTLISTED"] ?? 0) + (byStatus["INTERVIEW"] ?? 0) + (byStatus["HIRED"] ?? 0), total),
      interviewRate: pct((byStatus["INTERVIEW"] ?? 0) + (byStatus["HIRED"] ?? 0), total),
      hireRate: pct(byStatus["HIRED"] ?? 0, total),
    },
    trend,
    byJob,
    statusDistribution: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
  };
}
