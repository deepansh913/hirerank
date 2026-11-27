import { NextResponse } from "next/server";
import { requireHRCompany, AuthError } from "@/lib/auth/guards";
import { getHrAnalytics } from "@/services/analytics/service";
import { toCsv } from "@/lib/security/csv";
import { audit } from "@/services/audit";

// CSV export of recruitment analytics for the HR user's own company.
export async function GET(request: Request) {
  try {
    const { session, companyId } = await requireHRCompany();
    const daysParam = Number(new URL(request.url).searchParams.get("days") ?? "30");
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

    const csv = toCsv(headers, rows);
    await audit({ actorId: session.userId, action: "analytics.exported", entityType: "Company", entityId: companyId });
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="hirerank-analytics.csv"',
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.code === "UNAUTHENTICATED" ? 401 : 403 });
    }
    console.error("[api] analytics export:", err);
    return NextResponse.json({ ok: false, error: "Export failed." }, { status: 500 });
  }
}
