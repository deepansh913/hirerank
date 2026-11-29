"use client";

import * as React from "react";
import { Loader2, ScanSearch, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { runAtsAuditAction } from "@/actions/ats";
import { atsBand, type AtsAuditResult } from "@/services/ats/audit";

function ScoreRing({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 80 80" className="size-24 -rotate-90">
        <circle cx="40" cy="40" r="34" fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
        <circle
          cx="40" cy="40" r="34" fill="none"
          stroke={pct >= 85 ? "var(--sage)" : pct >= 70 ? "var(--copper)" : "var(--slate)"}
          strokeWidth="8" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * 2 * Math.PI * 34} ${2 * Math.PI * 34}`}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold tabular-nums">{Math.round(pct)}</span>
        <span className="text-[9px] uppercase tracking-wide text-muted-foreground">/ 100</span>
      </span>
    </div>
  );
}

export function AtsAuditPanel({ resumeId, filename }: { resumeId: string; filename: string }) {
  const [audit, setAudit] = React.useState<AtsAuditResult | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function run() {
    setLoading(true);
    const res = await runAtsAuditAction(resumeId);
    setLoading(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setAudit(res.audit);
  }

  const band = audit ? atsBand(audit.total) : null;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ScanSearch className="size-4 text-primary" /> 100-point ATS audit
          </h3>
          <p className="text-xs text-muted-foreground">
            How machine-readable is <span className="font-medium">{filename}</span>? Runs instantly in your browser session — no AI needed.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={run} disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : <ScanSearch className="size-4" />}
          {audit ? "Re-run" : "Run audit"}
        </Button>
      </div>

      {audit && band && (
        <div className="mt-4 space-y-4">
          <div className="flex items-center gap-4">
            <ScoreRing value={audit.total} />
            <div>
              <Badge variant={band.variant}>{band.label}</Badge>
              <p className="mt-1 text-xs text-muted-foreground">
                {audit.wordCount} words · {audit.detectedSkills.length} recognized skills
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {audit.breakdown.map((c) => (
              <div key={c.label}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{c.label}</span>
                  <span className="tabular-nums">{c.score}/{c.max}</span>
                </div>
                <Progress value={c.max === 0 ? 0 : (c.score / c.max) * 100} className="mt-0.5 h-1.5" />
              </div>
            ))}
          </div>

          {audit.tips.length > 0 && (
            <div className="rounded-md border border-border bg-surface-1 p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold">
                <Lightbulb className="size-3.5 text-copper" /> How to gain points
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                {audit.tips.map((t) => (
                  <li key={t} className="flex gap-1.5">
                    <span className="text-copper">›</span> {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {audit.detectedSkills.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Detected skills</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {audit.detectedSkills.slice(0, 24).map((s) => (
                  <Badge key={s} variant="secondary">{s}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}