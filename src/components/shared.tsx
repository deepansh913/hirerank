import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { ApplicationStatus, ScoreBreakdown } from "@/lib/types";

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "success" | "warning" | "destructive" | "info"> = {
  APPLIED: "info",
  UNDER_REVIEW: "secondary",
  SHORTLISTED: "warning",
  INTERVIEW: "warning",
  HIRED: "success",
  REJECTED: "destructive",
  WITHDRAWN: "secondary",
  DRAFT: "secondary",
  PUBLISHED: "success",
  CLOSED: "destructive",
  COMPLETED: "success",
  PENDING: "warning",
  FAILED: "destructive",
  HIGH: "success",
  MEDIUM: "warning",
  LOW: "destructive",
  SCHEDULED: "info",
  CANCELLED: "destructive",
};

const STATUS_LABELS: Record<string, string> = {
  APPLIED: "Applied",
  UNDER_REVIEW: "Under Review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
  COMPLETED: "Parsed",
  PENDING: "Parsing…",
  FAILED: "Parse failed",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
  SCHEDULED: "Scheduled",
  CANCELLED: "Cancelled",
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  TEMPORARY: "Temporary",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
  ENTRY: "Entry",
  MID: "Mid",
  SENIOR: "Senior",
  LEAD: "Lead",
  PRINCIPAL: "Principal",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge variant={STATUS_VARIANTS[status] ?? "secondary"} className={cn("whitespace-nowrap", className)}>
      {statusLabel(status)}
    </Badge>
  );
}

export function ScoreBadge({ score }: { score: number | null | undefined }) {
  if (score == null) return <span className="text-sm text-muted-foreground">—</span>;
  const variant = score >= 75 ? "success" : score >= 50 ? "warning" : "destructive";
  return (
    <Badge variant={variant} className="tabular-nums">
      {score.toFixed(0)}/100
    </Badge>
  );
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
  icon,
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-12 text-center">
      {icon && <div className="mb-3 text-muted-foreground">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-4 inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-destructive" role="alert">{message}</p>;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  href?: string;
}) {
  const inner = (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm transition-colors hover:border-foreground/20">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

const BREAKDOWN_LABELS: Record<keyof ScoreBreakdown, string> = {
  requiredSkills: "Required skills",
  preferredSkills: "Preferred skills",
  experience: "Experience",
  roleRelevance: "Role relevance",
  projects: "Project evidence",
};

/** Explainable score breakdown with one bar per criterion. */
export function ScoreBreakdownBars({ breakdown }: { breakdown: ScoreBreakdown }) {
  return (
    <div className="space-y-3">
      {(Object.keys(BREAKDOWN_LABELS) as (keyof ScoreBreakdown)[]).map((key) => {
        const c = breakdown[key];
        const pct = c.max > 0 ? Math.round((c.score / c.max) * 100) : 0;
        return (
          <div key={key}>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium">{BREAKDOWN_LABELS[key]}</span>
              <span className="tabular-nums text-muted-foreground">
                {c.score.toFixed(1)} / {c.max}
              </span>
            </div>
            <Progress value={pct} className="mt-1 h-2" />
            <p className="mt-1 text-xs text-muted-foreground">{c.detail}</p>
          </div>
        );
      })}
    </div>
  );
}

export type { ApplicationStatus };
