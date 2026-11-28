// Roadmap service — all career-roadmap persistence, always scoped to the
// signed-in candidate (candidateId). Cross-user access returns NOT_FOUND.
//
// Versioned regeneration: a roadmap belongs to a "series" (seriesId). Calling
// regenerateRoadmap creates version N+1 in the same series and carries over
// progress by matching stable task keys, so completed work is never lost.

import { prisma } from "@/lib/db/prisma";
import { normalizeSkill, normalizeSkillList } from "@/services/ranking/skills";
import { rankResume, type RankJobInput } from "@/services/ranking/engine";
import type {
  GeneratedRoadmap,
  RankingResult,
  SkillGapItem,
  TaskStatus,
} from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import { generateRoadmap } from "./generator";
import { analyzeSkillGap } from "./skill-gap";
import { RESOURCES, VERIFIED_AT } from "./catalog";

export class RoadmapServiceError extends Error {
  code: "NOT_FOUND" | "FORBIDDEN" | "VALIDATION" | "CONFLICT";
  constructor(code: RoadmapServiceError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
}

async function getProfile(candidateId: string) {
  const profile = await prisma.candidateProfile.findUnique({ where: { id: candidateId } });
  if (!profile) throw new RoadmapServiceError("NOT_FOUND", "Candidate profile not found.");
  return profile;
}

async function getDefaultResumeText(candidateId: string): Promise<string | null> {
  const resume = await prisma.resume.findFirst({
    where: { candidateId, parsingStatus: "COMPLETED", extractedText: { not: null } },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: { extractedText: true },
  });
  return resume?.extractedText ?? null;
}

function resourceRows(resourceKeys: string[]) {
  const seen = new Set<string>();
  const rows: { title: string; url: string; provider: string | null; kind: string; verified: boolean; verifiedAt: Date }[] = [];
  for (const key of resourceKeys) {
    const r = RESOURCES[key];
    if (!r || seen.has(key)) continue;
    seen.add(key);
    rows.push({
      title: r.title,
      url: r.url,
      provider: r.provider,
      kind: r.kind,
      verified: true, // catalog entries are verified by construction (fetched 2026-11-28)
      verifiedAt: new Date(VERIFIED_AT),
    });
  }
  return rows;
}

async function persistRoadmap(params: {
  candidateId: string;
  generated: GeneratedRoadmap;
  source: "MANUAL" | "JOB";
  jobId?: string | null;
  gap: SkillGapItem[];
  seriesId?: string;
  version?: number;
}) {
  const { candidateId, generated, source, jobId, gap, seriesId, version } = params;
  const allResourceKeys = generated.phases.flatMap((p) => p.tasks.flatMap((t) => t.resourceKeys));

  return prisma.careerRoadmap.create({
    data: {
      candidateId,
      jobId: jobId ?? null,
      seriesId: seriesId ?? undefined, // undefined → Prisma default (new cuid)
      version: version ?? 1,
      title: generated.title,
      targetRole: generated.targetRole,
      source,
      status: "ACTIVE",
      summary: generated.summary,
      gapAnalysis: gap,
      phases: {
        create: generated.phases.map((p, pi) => ({
          order: pi,
          title: p.title,
          description: p.description,
          targetWeeks: p.targetWeeks,
          tasks: {
            create: p.tasks.map((t, ti) => ({
              key: t.key,
              order: ti,
              title: t.title,
              description: t.description,
              kind: t.kind,
              status: "TODO",
              estimatedHours: t.estimatedHours,
              resources: { create: resourceRows(t.resourceKeys) },
            })),
          },
        })),
      },
      // Roadmap-level copy of every used resource (for the "all resources" view).
      resources: { create: resourceRows(allResourceKeys) },
    },
    include: {
      phases: { orderBy: { order: "asc" }, include: { tasks: { orderBy: { order: "asc" } } } },
    },
  });
}

async function syncCandidateSkills(
  candidateId: string,
  gap: SkillGapItem[],
  source: "JOB" | "ROADMAP",
  jobId: string | null,
  roadmapId: string,
) {
  for (const item of gap) {
    const name = normalizeSkill(item.skill) ?? item.skill;
    await prisma.candidateSkill.upsert({
      where: { candidateId_name: { candidateId, name } },
      create: {
        candidateId,
        name,
        label: item.skill,
        status: item.status,
        source,
        evidence: item.evidence,
        jobId,
        roadmapId,
      },
      update: { label: item.skill, status: item.status, evidence: item.evidence, jobId, roadmapId },
    });
  }
}

// ── Read operations ─────────────────────────────────────────────────────

export async function listRoadmaps(candidateId: string) {
  const all = await prisma.careerRoadmap.findMany({
    where: { candidateId },
    orderBy: { createdAt: "desc" },
    include: {
      job: { select: { id: true, title: true, company: { select: { name: true } } } },
    },
  });
  // Latest version per series only.
  const latest = new Map<string, (typeof all)[number]>();
  for (const r of all) {
    const cur = latest.get(r.seriesId);
    if (!cur || r.version > cur.version) latest.set(r.seriesId, r);
  }
  const result = await Promise.all(
    [...latest.values()].map(async (r) => {
      const taskCount = await prisma.roadmapTask.count({ where: { phase: { roadmapId: r.id } } });
      const doneCount = await prisma.roadmapProgress.count({
        where: { roadmapId: r.id, status: "DONE" },
      });
      return {
        ...r,
        taskCount,
        doneCount,
        percent: taskCount === 0 ? 0 : Math.round((doneCount / taskCount) * 100),
      };
    }),
  );
  return result.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

export async function getRoadmap(candidateId: string, roadmapId: string) {
  const roadmap = await prisma.careerRoadmap.findFirst({
    where: { id: roadmapId, candidateId },
    include: {
      job: { select: { id: true, title: true, company: { select: { name: true } } } },
      phases: {
        orderBy: { order: "asc" },
        include: {
          tasks: {
            orderBy: { order: "asc" },
            include: { resources: { orderBy: { createdAt: "asc" } } },
          },
        },
      },
      progress: true,
      resources: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!roadmap) throw new RoadmapServiceError("NOT_FOUND", "Roadmap not found.");
  return roadmap;
}

export async function getRoadmapVersions(candidateId: string, seriesId: string) {
  return prisma.careerRoadmap.findMany({
    where: { candidateId, seriesId },
    orderBy: { version: "desc" },
    select: { id: true, version: true, status: true, createdAt: true, summary: true },
  });
}

export function progressSummary(roadmap: {
  phases: { tasks: { key: string; status: string }[] }[];
  progress: { taskKey: string; status: string }[];
}) {
  const tasks = roadmap.phases.flatMap((p) => p.tasks);
  const total = tasks.length;
  const progressByKey = new Map(roadmap.progress.map((p) => [p.taskKey, p.status]));
  // Task status is the live source; progress rows preserve it across versions.
  const done = tasks.filter(
    (t) => t.status === "DONE" || progressByKey.get(t.key) === "DONE",
  ).length;
  const skipped = tasks.filter((t) => t.status === "SKIPPED").length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, skipped, percent };
}

// ── Create operations ───────────────────────────────────────────────────

export async function createManualRoadmap(candidateId: string, targetRole: string) {
  const role = targetRole.trim();
  if (role.length < 2 || role.length > 80) {
    throw new RoadmapServiceError("VALIDATION", "Target role must be between 2 and 80 characters.");
  }
  const profile = await getProfile(candidateId);
  const resumeText = await getDefaultResumeText(candidateId);
  const gap = analyzeSkillGap({
    candidateSkills: asStringArray(profile.skills),
    requiredSkills: [],
    preferredSkills: asStringArray(profile.skills).slice(0, 8), // self-target: keep current skills sharp
    resumeText,
  });
  const generated = generateRoadmap({ targetRole: role, gap });
  const roadmap = await persistRoadmap({ candidateId, generated, source: "MANUAL", gap });
  await syncCandidateSkills(candidateId, gap, "ROADMAP", null, roadmap.id);
  return roadmap;
}

export async function createRoadmapFromJob(candidateId: string, jobId: string) {
  const job = await prisma.job.findFirst({ where: { id: jobId, status: "PUBLISHED" } });
  if (!job) throw new RoadmapServiceError("NOT_FOUND", "Job not found.");

  // Idempotent: an ACTIVE roadmap for this job already exists → return it.
  const existing = await prisma.careerRoadmap.findFirst({
    where: { candidateId, jobId, status: "ACTIVE" },
    orderBy: { version: "desc" },
  });
  if (existing) return existing;

  const profile = await getProfile(candidateId);
  const resumeText = await getDefaultResumeText(candidateId);
  const gap = analyzeSkillGap({
    candidateSkills: asStringArray(profile.skills),
    requiredSkills: asStringArray(job.requiredSkills),
    preferredSkills: asStringArray(job.preferredSkills),
    resumeText,
  });
  const generated = generateRoadmap({
    targetRole: job.title,
    jobTitle: job.title,
    jobDescription: [job.description, job.requirements, job.responsibilities].filter(Boolean).join(" "),
    gap,
  });
  const roadmap = await persistRoadmap({
    candidateId,
    generated,
    source: "JOB",
    jobId: job.id,
    gap,
  });
  await syncCandidateSkills(candidateId, gap, "JOB", job.id, roadmap.id);
  return roadmap;
}

// ── Progress ────────────────────────────────────────────────────────────

export async function updateTaskStatus(
  candidateId: string,
  roadmapId: string,
  taskKey: string,
  status: string,
) {
  if (!TASK_STATUSES.includes(status as TaskStatus)) {
    throw new RoadmapServiceError("VALIDATION", `Invalid task status: ${status}`);
  }
  const roadmap = await prisma.careerRoadmap.findFirst({ where: { id: roadmapId, candidateId } });
  if (!roadmap) throw new RoadmapServiceError("NOT_FOUND", "Roadmap not found.");

  const task = await prisma.roadmapTask.findFirst({
    where: { key: taskKey, phase: { roadmapId } },
  });
  if (!task) throw new RoadmapServiceError("NOT_FOUND", "Task not found in this roadmap.");

  const updated = await prisma.roadmapTask.update({
    where: { id: task.id },
    data: { status },
  });
  await prisma.roadmapProgress.upsert({
    where: { roadmapId_taskKey: { roadmapId, taskKey } },
    create: {
      roadmapId,
      taskKey,
      status,
      completedAt: status === "DONE" ? new Date() : null,
    },
    update: {
      status,
      completedAt: status === "DONE" ? new Date() : null,
    },
  });

  // Auto-complete the roadmap when every task is DONE or SKIPPED.
  const total = await prisma.roadmapTask.count({ where: { phase: { roadmapId } } });
  const finished = await prisma.roadmapTask.count({
    where: { phase: { roadmapId }, status: { in: ["DONE", "SKIPPED"] } },
  });
  let roadmapStatus = roadmap.status;
  if (total > 0 && finished === total && roadmap.status !== "ARCHIVED") {
    roadmapStatus = "COMPLETED";
    await prisma.careerRoadmap.update({ where: { id: roadmapId }, data: { status: "COMPLETED" } });
  } else if (roadmap.status === "COMPLETED" && finished < total) {
    roadmapStatus = "ACTIVE";
    await prisma.careerRoadmap.update({ where: { id: roadmapId }, data: { status: "ACTIVE" } });
  }

  return { task: updated, roadmapStatus, percent: total === 0 ? 0 : Math.round((finished / total) * 100) };
}

// ── Versioned regeneration ──────────────────────────────────────────────

export async function regenerateRoadmap(candidateId: string, roadmapId: string) {
  const old = await getRoadmap(candidateId, roadmapId);

  const profile = await getProfile(candidateId);
  const resumeText = await getDefaultResumeText(candidateId);

  let job: { id: string; title: string; description: string; requirements: string | null; responsibilities: string | null; requiredSkills: unknown; preferredSkills: unknown } | null = null;
  if (old.jobId) {
    job = await prisma.job.findUnique({ where: { id: old.jobId } });
  }

  const gap = analyzeSkillGap({
    candidateSkills: asStringArray(profile.skills),
    requiredSkills: job ? asStringArray(job.requiredSkills) : [],
    preferredSkills: job ? asStringArray(job.preferredSkills) : asStringArray(profile.skills).slice(0, 8),
    resumeText,
  });

  const generated = generateRoadmap({
    targetRole: old.targetRole,
    jobTitle: job?.title ?? old.targetRole,
    jobDescription: job ? [job.description, job.requirements, job.responsibilities].filter(Boolean).join(" ") : null,
    gap,
  });

  const newRoadmap = await persistRoadmap({
    candidateId,
    generated,
    source: old.source as "MANUAL" | "JOB",
    jobId: old.jobId,
    gap,
    seriesId: old.seriesId,
    version: old.version + 1,
  });

  // Carry over progress by stable task key: completed tasks stay completed.
  const oldProgress = await prisma.roadmapProgress.findMany({ where: { roadmapId: old.id } });
  const newTasks = await prisma.roadmapTask.findMany({
    where: { phase: { roadmapId: newRoadmap.id } },
    select: { id: true, key: true },
  });
  const newTaskByKey = new Map(newTasks.map((t) => [t.key, t.id]));
  for (const p of oldProgress) {
    const newTaskId = newTaskByKey.get(p.taskKey);
    if (!newTaskId) continue; // task no longer exists in the new version
    await prisma.roadmapProgress.create({
      data: {
        roadmapId: newRoadmap.id,
        taskKey: p.taskKey,
        status: p.status,
        completedAt: p.completedAt,
      },
    });
    await prisma.roadmapTask.update({ where: { id: newTaskId }, data: { status: p.status } });
  }

  // Archive the superseded version.
  await prisma.careerRoadmap.update({
    where: { id: old.id },
    data: { status: "ARCHIVED" },
  });

  await syncCandidateSkills(candidateId, gap, old.source === "JOB" ? "JOB" : "ROADMAP", old.jobId, newRoadmap.id);
  return getRoadmap(candidateId, newRoadmap.id);
}

// ── Lifecycle ──────────────────────────────────────────────────────────

export async function archiveRoadmap(candidateId: string, roadmapId: string) {
  const roadmap = await prisma.careerRoadmap.findFirst({ where: { id: roadmapId, candidateId } });
  if (!roadmap) throw new RoadmapServiceError("NOT_FOUND", "Roadmap not found.");
  return prisma.careerRoadmap.update({ where: { id: roadmapId }, data: { status: "ARCHIVED" } });
}

export async function deleteRoadmap(candidateId: string, roadmapId: string) {
  const roadmap = await prisma.careerRoadmap.findFirst({ where: { id: roadmapId, candidateId } });
  if (!roadmap) throw new RoadmapServiceError("NOT_FOUND", "Roadmap not found.");
  await prisma.careerRoadmap.delete({ where: { id: roadmapId } });
  return { ok: true };
}

// ── Job readiness (job page: match score + skill readiness) ─────────────

export async function getJobReadiness(candidateId: string, jobId: string): Promise<{
  jobFound: boolean;
  score: RankingResult | null;
  gap: SkillGapItem[];
  existingRoadmapId: string | null;
}> {
  const job = await prisma.job.findFirst({ where: { id: jobId, status: "PUBLISHED" } });
  if (!job) return { jobFound: false, score: null, gap: [], existingRoadmapId: null };

  const profile = await getProfile(candidateId);
  const resume = await prisma.resume.findFirst({
    where: { candidateId, parsingStatus: "COMPLETED" },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  let score: RankingResult | null = null;
  if (resume?.extractedText) {
    const jobInput: RankJobInput = {
      title: job.title,
      description: job.description,
      responsibilities: job.responsibilities,
      requirements: job.requirements,
      requiredSkills: asStringArray(job.requiredSkills),
      preferredSkills: asStringArray(job.preferredSkills),
      minExperienceYears: job.minExperienceYears,
      experienceLevel: job.experienceLevel,
    };
    const parsed = (resume.parsedData ?? null) as Parameters<typeof rankResume>[0]["parsed"];
    score = rankResume({ resumeText: resume.extractedText, parsed, job: jobInput });
  }

  const gap = analyzeSkillGap({
    candidateSkills: asStringArray(profile.skills),
    requiredSkills: asStringArray(job.requiredSkills),
    preferredSkills: asStringArray(job.preferredSkills),
    resumeText: resume?.extractedText ?? null,
  });

  const existing = await prisma.careerRoadmap.findFirst({
    where: { candidateId, jobId, status: "ACTIVE" },
    orderBy: { version: "desc" },
    select: { id: true },
  });

  return { jobFound: true, score, gap, existingRoadmapId: existing?.id ?? null };
}

export { normalizeSkillList };
