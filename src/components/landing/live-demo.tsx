"use client";

import * as React from "react";
import { Play, RotateCcw, BadgeCheck, XCircle } from "lucide-react";
import { rankResume, type RankJobInput } from "@/services/ranking/engine";
import type { RankingResult, ScoreCriterion } from "@/lib/types";
import { SCORE_CRITERIA } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const SAMPLE_RESUME = `Aisha Rahman — Backend Engineer
Skills: TypeScript, Node.js, PostgreSQL, Docker, REST APIs, Git
Experience: 4 years building APIs. Built a payments service that processed 2M transactions/day and reduced latency by 40%. Designed the schema and wrote the migration tooling for PostgreSQL.
Projects: order-api (Node.js, PostgreSQL, Docker) — deployed with CI/CD.`;

const SAMPLE_JOB = `Senior Backend Engineer — build and scale our payments platform. You will design REST APIs, own PostgreSQL schema design, and ship services in Docker on AWS.`;

const SAMPLE_REQUIRED = "TypeScript, Node.js, PostgreSQL, REST APIs";
const SAMPLE_PREFERRED = "Docker, AWS";

const CRITERIA_LABEL: Record<ScoreCriterion, string> = {
  requiredSkills: "Required skills",
  preferredSkills: "Preferred skills",
  experience: "Experience",
  roleRelevance: "Role relevance",
  projects: "Projects",
};

export function LiveDemo() {
  const [resume, setResume] = React.useState(SAMPLE_RESUME);
  const [jobDesc, setJobDesc] = React.useState(SAMPLE_JOB);
  const [required, setRequired] = React.useState(SAMPLE_REQUIRED);
  const [preferred, setPreferred] = React.useState(SAMPLE_PREFERRED);
  const [result, setResult] = React.useState<RankingResult | null>(null);

  function compute() {
    const job: RankJobInput = {
      title: "Demo role",
      description: jobDesc,
      requiredSkills: required.split(",").map((s) => s.trim()).filter(Boolean),
      preferredSkills: preferred.split(",").map((s) => s.trim()).filter(Boolean),
      minExperienceYears: 2,
      experienceLevel: "MID",
    };
    // The REAL engine, running in your browser — same code the server uses.
    setResult(rankResume({ resumeText: resume, parsed: null, job }));
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="demo-resume">Resume text</Label>
          <Textarea id="demo-resume" value={resume} onChange={(e) => setResume(e.target.value)} className="min-h-40 font-mono text-xs" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="demo-job">Job description</Label>
          <Textarea id="demo-job" value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} className="min-h-24 font-mono text-xs" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="demo-req">Required skills (comma separated)</Label>
            <Input id="demo-req" value={required} onChange={(e) => setRequired(e.target.value)} className="text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="demo-pref">Preferred skills</Label>
            <Input id="demo-pref" value={preferred} onChange={(e) => setPreferred(e.target.value)} className="text-xs" />
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={compute}>
            <Play className="size-4" /> Compute match score
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setResume(SAMPLE_RESUME);
              setJobDesc(SAMPLE_JOB);
              setRequired(SAMPLE_REQUIRED);
              setPreferred(SAMPLE_PREFERRED);
              setResult(null);
            }}
          >
            <RotateCcw className="size-4" /> Reset
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          This runs the production <code>rankResume</code> engine (rule-based-v1) directly in your browser — no server call, no fabricated numbers.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        {!result ? (
          <p className="flex h-full min-h-40 items-center justify-center text-center text-sm text-muted-foreground">
            Press “Compute match score” to see the real 0–100 score, the per-criterion breakdown and the matched / missing skills.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative size-20 shrink-0">
                <svg viewBox="0 0 80 80" className="size-20 -rotate-90">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="40" cy="40" r="34" fill="none" stroke="var(--copper)" strokeWidth="8"
                    strokeDasharray={`${(result.overallScore / 100) * 2 * Math.PI * 34} ${2 * Math.PI * 34}`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums">
                  {Math.round(result.overallScore)}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold">Overall match score</p>
                <p className="text-xs text-muted-foreground">
                  {result.method} · {result.methodologyVersion} · confidence {result.confidence.toLowerCase()}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Decision support only — a human always decides.</p>
              </div>
            </div>

            <div className="space-y-2">
              {SCORE_CRITERIA.map((c) => {
                const comp = result.breakdown[c];
                const pct = comp.max === 0 ? 0 : (comp.score / comp.max) * 100;
                return (
                  <div key={c}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{CRITERIA_LABEL[c]}</span>
                      <span className="tabular-nums">{comp.score.toFixed(1)}/{comp.max}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div className={cn("h-full rounded-full", pct >= 70 ? "bg-sage" : pct >= 40 ? "bg-copper" : "bg-slate")} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {result.matchedSkills.map((s) => (
                <Badge key={s} variant="success" className="gap-1"><BadgeCheck className="size-3" />{s}</Badge>
              ))}
              {result.missingSkills.map((s) => (
                <Badge key={s} variant="destructive" className="gap-1"><XCircle className="size-3" />{s}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
