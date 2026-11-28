// Deterministic roadmap generator.
//
// Given a target role (and optionally a job), produce a structured roadmap:
// a gap-closing phase first (one task per missing/weak required skill), then
// the role-family template phases. Task keys are stable across regenerations
// so completed progress can be carried over (see service.regenerateRoadmap).

import { normalizeSkill } from "@/services/ranking/skills";
import type { GeneratedPhase, GeneratedRoadmap, SkillGapItem } from "@/lib/types";
import { detectRoleFamily, ROLE_TEMPLATES, SKILL_RESOURCES } from "./catalog";

export function generateRoadmap(input: {
  targetRole: string;
  jobTitle?: string | null;
  jobDescription?: string | null;
  gap: SkillGapItem[];
}): GeneratedRoadmap {
  const family = detectRoleFamily(
    [input.targetRole, input.jobTitle ?? "", input.jobDescription ?? ""].join(" "),
  );
  const template = ROLE_TEMPLATES[family];

  const phases: GeneratedPhase[] = template.map((p, pi) => ({
    key: `${family}-p${pi}`,
    title: p.title,
    description: p.description,
    targetWeeks: p.targetWeeks,
    tasks: p.tasks.map((t, ti) => ({
      key: `${family}-p${pi}-t${ti}`,
      title: t.title,
      description: t.description,
      kind: t.kind,
      estimatedHours: t.estimatedHours,
      resourceKeys: t.resourceKeys,
    })),
  }));

  // Gap-closing phase goes first: one task per required skill that is missing
  // or only mentioned (not demonstrated). Capped to keep roadmaps focused.
  const gaps = input.gap.filter(
    (g) => g.required && (g.status === "NOT_EVIDENCED" || g.status === "NEEDS_IMPROVEMENT"),
  );
  if (gaps.length > 0) {
    const gapPhase: GeneratedPhase = {
      key: "gap-focus",
      title: "Close your skill gaps first",
      description:
        "Targeted work on the required skills that are not yet demonstrated in your profile. Complete these before the deeper phases.",
      targetWeeks: Math.max(1, Math.ceil(gaps.length / 2)),
      tasks: gaps.slice(0, 6).map((g) => {
        const canonical = normalizeSkill(g.skill) ?? g.skill;
        const slug = canonical.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        return {
          key: `gap-${slug}`,
          title: `Learn & evidence: ${g.skill}`,
          description:
            g.status === "NEEDS_IMPROVEMENT"
              ? `You list ${g.skill}, but your resume shows no concrete achievement with it. Build a small project that uses it and add the result to your resume.`
              : `${g.skill} is required for this role and not yet in your profile. Learn the basics, then build one small thing with it.`,
          kind: "LEARN" as const,
          estimatedHours: 10,
          resourceKeys: SKILL_RESOURCES[canonical] ?? SKILL_RESOURCES.default,
        };
      }),
    };
    phases.unshift(gapPhase);
  }

  const taskCount = phases.reduce((sum, p) => sum + p.tasks.length, 0);
  const hours = phases.reduce((sum, p) => sum + p.tasks.reduce((s, t) => s + t.estimatedHours, 0), 0);
  const summary = `${phases.length} phases · ${taskCount} tasks · ~${hours}h · ${gaps.length} prioritized skill gap${gaps.length === 1 ? "" : "s"}`;

  return {
    title: `${input.targetRole} roadmap`,
    targetRole: input.targetRole,
    summary,
    phases,
  };
}
