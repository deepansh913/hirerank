import Link from "next/link";
import { Download, BarChart3 } from "lucide-react";
import { requireHRCompany } from "@/lib/auth/guards";
import { getHrAnalytics } from "@/services/analytics/service";
import { PageHeader, StatCard, EmptyState, statusLabel } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { FunnelChart, TrendChart, ByJobChart, StatusPieChart } from "@/components/hr/analytics-charts-lazy";
import { cn } from "@/lib/utils";

export const metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const PERIODS = [7, 30, 90, 365] as const;

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const sp = await searchParams;
  const daysParam = Number(sp.days ?? "30");
  const days = (PERIODS as readonly number[]).includes(daysParam) ? daysParam : 30;

  const analytics = await getHrAnalytics(companyId, days);
  const t = analytics.totals;

  const funnelData = [
    { stage: "Applied", count: analytics.funnel.applied },
    { stage: "Review", count: analytics.funnel.underReview },
    { stage: "Shortlist", count: analytics.funnel.shortlisted },
    { stage: "Interview", count: analytics.funnel.interview },
    { stage: "Hired", count: analytics.funnel.hired },
    { stage: "Rejected", count: analytics.funnel.rejected },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment analytics"
        description="All numbers are computed from real application data. Percentages never divide by zero."
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href={`/api/hr/analytics/export?days=${days}`} download>
              <Download className="size-3.5" /> Export CSV
            </a>
          </Button>
        }
      />

      <div className="flex items-center gap-1">
        <span className="mr-1 text-xs text-muted-foreground">Period:</span>
        {PERIODS.map((p) => (
          <Link
            key={p}
            href={`/hr/analytics?days=${p}`}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-medium",
              days === p ? "bg-primary text-primary-foreground" : "border border-border hover:bg-accent",
            )}
          >
            {p === 365 ? "1 year" : `${p}d`}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Jobs" value={t.jobsTotal} hint={`${t.jobsPublished} published · ${t.jobsDraft} draft · ${t.jobsClosed} closed`} />
        <StatCard label={`Applications (last ${days}d)`} value={t.applicationsLastDays} hint={`${t.applicationsTotal} all time`} />
        <StatCard label="Average match score" value={t.averageScore != null ? t.averageScore.toFixed(1) : "—"} hint="across scored applications" />
        <StatCard label="Hire rate" value={`${analytics.rates.hireRate}%`} hint={`shortlist ${analytics.rates.shortlistRate}% · interview ${analytics.rates.interviewRate}%`} />
      </div>

      {t.applicationsTotal === 0 ? (
        <EmptyState
          title="No application data yet"
          description="Publish a job and wait for candidates — charts will populate automatically."
          actionHref="/hr/jobs/new"
          actionLabel="Post a job"
          icon={<BarChart3 className="size-8" />}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <FunnelChart data={funnelData} />
          <TrendChart data={analytics.trend} />
          <ByJobChart data={analytics.byJob} />
          <StatusPieChart data={analytics.statusDistribution.map((s) => ({ status: statusLabel(s.status), count: s.count }))} />
        </div>
      )}
    </div>
  );
}
