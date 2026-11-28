// Scoped context builder for the Career Copilot.
//
// HARD RULE: the context contains ONLY the signed-in candidate's own rows
// (profile, skills, resumes, applications, saved jobs, roadmaps, projects).
// Every query is filtered by candidateId — cross-user data can never leak in.

import { prisma } from "@/lib/db/prisma";
import { MAX_CONTEXT_CHARS } from "./prompts";

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/**
 * Build a compact, own-data-only context string for the model.
 * Capped at MAX_CONTEXT_CHARS so prompts stay small and cheap.
 */
export async function buildCandidateContext(candidateId: string): Promise<string> {
  const [profile, resumes, applications, savedJobs, roadmaps, projects, skills] = await Promise.all([
    prisma.candidateProfile.findUnique({ where: { id: candidateId } }),
    prisma.resume.findMany({
      where: { candidateId, parsingStatus: "COMPLETED" },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      take: 2,
      select: { originalFilename: true, extractedText: true, isDefault: true },
    }),
    prisma.application.findMany({
      where: { candidateId },
      orderBy: { appliedAt: "desc" },
      take: 10,
      select: {
        status: true,
        appliedAt: true,
        score: { select: { overallScore: true, matchedSkills: true, missingSkills: true } },
        job: { select: { title: true, company: { select: { name: true } } } },
      },
    }),
    prisma.savedJob.findMany({
      where: { candidateId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { job: { select: { title: true, company: { select: { name: true } } } } },
    }),
    prisma.careerRoadmap.findMany({
      where: { candidateId, status: "ACTIVE" },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { title: true, targetRole: true, version: true, summary: true },
    }),
    prisma.candidateProject.findMany({
      where: { candidateId },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { title: true, techStack: true, repoUrl: true, verified: true },
    }),
    prisma.candidateSkill.findMany({
      where: { candidateId },
      orderBy: { updatedAt: "desc" },
      take: 30,
      select: { label: true, status: true },
    }),
  ]);

  if (!profile) return "(no profile)";

  const lines: string[] = ["CANDIDATE CONTEXT (this candidate's own data only):"];
  if (profile.headline) lines.push(`- Headline: ${profile.headline}`);
  if (profile.summary) lines.push(`- Summary: ${truncate(profile.summary, 300)}`);
  if (profile.location) lines.push(`- Location: ${profile.location}`);
  const profileSkills = asStringArray(profile.skills);
  if (profileSkills.length > 0) lines.push(`- Profile skills: ${profileSkills.join(", ")}`);

  if (skills.length > 0) {
    const byStatus = skills.map((s) => `${s.label} (${s.status.toLowerCase().replace("_", " ")})`).join(", ");
    lines.push(`- Skill assessments: ${truncate(byStatus, 500)}`);
  }

  if (resumes.length > 0) {
    const r = resumes[0];
    lines.push(`- Default resume: ${r.originalFilename}`);
    if (r.extractedText) lines.push(`- Resume excerpt: ${truncate(r.extractedText.replace(/\s+/g, " "), 1200)}`);
  }

  if (applications.length > 0) {
    lines.push("- Applications:");
    for (const a of applications) {
      const score = a.score ? ` score ${Math.round(a.score.overallScore)}/100` : "";
      const missing = asStringArray(a.score?.missingSkills);
      lines.push(
        `  · ${a.job.title} at ${a.job.company.name} — ${a.status.toLowerCase().replace("_", " ")}${score}${missing.length ? `; missing: ${missing.slice(0, 5).join(", ")}` : ""}`,
      );
    }
  }

  if (savedJobs.length > 0) {
    lines.push(`- Saved jobs: ${savedJobs.map((s) => `${s.job.title} (${s.job.company.name})`).join("; ")}`);
  }

  if (roadmaps.length > 0) {
    lines.push("- Active roadmaps:");
    for (const r of roadmaps) lines.push(`  · ${r.title} (v${r.version})${r.summary ? ` — ${r.summary}` : ""}`);
  }

  if (projects.length > 0) {
    lines.push("- Portfolio projects:");
    for (const p of projects) {
      const tech = asStringArray(p.techStack).join(", ");
      lines.push(`  · ${p.title}${tech ? ` [${tech}]` : ""}${p.repoUrl ? ` (${p.repoUrl})` : ""}${p.verified ? " [repo verified]" : ""}`);
    }
  }

  return truncate(lines.join("\n"), MAX_CONTEXT_CHARS);
}
