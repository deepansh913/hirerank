"use client";

import * as React from "react";
import Link from "next/link";
import { GitCompare, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ApplicantRow {
  id: string;
  candidateName: string;
  candidateEmail: string;
  appliedAt: string;
  status: string;
  score: number | null;
  confidence: string | null;
  resumeFilename: string;
  parsingStatus: string;
}

const MAX_COMPARE = 4;

export function ApplicantsTable({
  jobId,
  rows,
  baseQuery,
}: {
  jobId: string;
  rows: ApplicantRow[];
  baseQuery: string; // current query string without ids, e.g. "sort=score_desc&status=APPLIED"
}) {
  const [selected, setSelected] = React.useState<string[]>([]);

  const toggle = (id: string) => {
    setSelected((sel) => {
      if (sel.includes(id)) return sel.filter((x) => x !== id);
      if (sel.length >= MAX_COMPARE) return sel;
      return [...sel, id];
    });
  };

  const compareHref = `/hr/compare?jobId=${jobId}&ids=${selected.join(",")}${baseQuery ? `&${baseQuery}` : ""}`;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Select up to {MAX_COMPARE} applicants to compare side by side.
        </p>
        <Button size="sm" disabled={selected.length < 2} asChild={selected.length >= 2}>
          {selected.length >= 2 ? (
            <Link href={compareHref}><GitCompare className="size-4" /> Compare {selected.length} selected</Link>
          ) : (
            <span><GitCompare className="size-4" /> Compare {selected.length} selected</span>
          )}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2.5 font-medium"> </th>
              <th className="px-3 py-2.5 font-medium">Candidate</th>
              <th className="px-3 py-2.5 font-medium">Score</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 font-medium">Applied</th>
              <th className="px-3 py-2.5 font-medium">Resume</th>
              <th className="px-3 py-2.5 font-medium"> </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0 hover:bg-accent/40">
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label={`Select ${r.candidateName} for comparison`}
                    checked={selected.includes(r.id)}
                    onChange={() => toggle(r.id)}
                    className="h-4 w-4 rounded border-input"
                  />
                </td>
                <td className="px-3 py-2.5">
                  <p className="font-medium">{r.candidateName}</p>
                  <p className="text-xs text-muted-foreground">{r.candidateEmail}</p>
                </td>
                <td className="px-3 py-2.5 tabular-nums">
                  {r.score != null ? (
                    <span className={r.score >= 75 ? "font-semibold text-emerald-600 dark:text-emerald-400" : r.score >= 50 ? "font-semibold text-amber-600 dark:text-amber-400" : "font-semibold text-destructive"}>
                      {r.score.toFixed(0)}/100
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                  {r.confidence && <span className="ml-1 text-[10px] text-muted-foreground">{r.confidence}</span>}
                </td>
                <td className="px-3 py-2.5">{r.status}</td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">{new Date(r.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">
                  {r.resumeFilename}
                  {r.parsingStatus !== "COMPLETED" && <span className="block text-[10px] text-amber-600">not parsed</span>}
                </td>
                <td className="px-3 py-2.5">
                  <Link href={`/hr/candidates/${r.id}`} className="text-xs font-medium text-primary hover:underline">
                    Review →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No applicants match these filters.</p>}
    </div>
  );
}
