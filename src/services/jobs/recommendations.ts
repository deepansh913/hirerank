// Job recommendation service for candidates. Uses real profile + job data:
// skill overlap, preferred titles, locations, employment types and salary.

import { prisma } from "@/lib/db/prisma";
import { normalizeSkillList, skillsEqual } from "@/services/ranking/skills";
import type { Job } from "@prisma/client";

export interface RecommendedJob extends Job {
  company: { id: string; name: string; logo: string | null };
  matchScore: number; // 0..100 recommendation relevance (not a hiring score)
  matchReasons: string[];
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
}

export async function getRecommendedJobs(
  candidateId: string,
  limit = 12,
): Promise<RecommendedJob[]> {
  const profile = await prisma.candidateProfile.findUnique({ where: { id: candidateId } });
  if (!profile) return [];

  const jobs = await prisma.job.findMany({
    where: { status: "PUBLISHED" },
    include: { company: { select: { id: true, name: true, logo: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const candidateSkills = normalizeSkillList(asStringArray(profile.skills));
  const preferredTitles = asStringArray(profile.preferredJobTitles).map((s) => s.toLowerCase());
  const preferredLocations = asStringArray(profile.preferredLocations).map((s) => s.toLowerCase());
  const preferredTypes = asStringArray(profile.preferredEmploymentTypes);
  const expMin = profile.expectedSalaryMin;
  const expMax = profile.expectedSalaryMax;

  const scored = jobs.map((job) => {
    let score = 0;
    const reasons: string[] = [];

    const jobRequired = normalizeSkillList(asStringArray(job.requiredSkills));
    const jobPreferred = normalizeSkillList(asStringArray(job.preferredSkills));
    const overlap = [...jobRequired, ...jobPreferred].filter((js) =>
      candidateSkills.some((cs) => skillsEqual(cs, js)),
    );
    if (overlap.length > 0) {
      const skillScore = Math.min(60, overlap.length * 12);
      score += skillScore;
      reasons.push(`Matches ${overlap.length} of your skills (${overlap.slice(0, 4).join(", ")}${overlap.length > 4 ? "…" : ""})`);
    }

    const titleLower = job.title.toLowerCase();
    if (preferredTitles.some((t) => t && (titleLower.includes(t) || t.includes(titleLower)))) {
      score += 20;
      reasons.push(`Matches your preferred job title "${job.title}"`);
    }

    const loc = (job.location ?? "").toLowerCase();
    if (job.workplaceType === "REMOTE") {
      score += 8;
      reasons.push("Remote position");
    } else if (preferredLocations.some((p) => p && loc.includes(p))) {
      score += 12;
      reasons.push(`Located in your preferred area (${job.location})`);
    }

    if (preferredTypes.includes(job.employmentType)) {
      score += 8;
      reasons.push(`Employment type matches your preference (${job.employmentType.replace(/_/g, " ").toLowerCase()})`);
    }

    if (expMin != null && job.salaryMax != null && job.salaryMax >= expMin) {
      score += 5;
      reasons.push("Salary range overlaps your expectation");
    } else if (expMax != null && job.salaryMin != null && job.salaryMin <= expMax) {
      score += 5;
      reasons.push("Salary range overlaps your expectation");
    }

    // Recency bonus, small.
    const daysOld = (Date.now() - new Date(job.createdAt).getTime()) / 86400000;
    score += Math.max(0, 5 - daysOld * 0.2);

    return { ...job, matchScore: Math.round(Math.min(100, score)), matchReasons: reasons };
  });

  return scored
    .filter((j) => j.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore || b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}
