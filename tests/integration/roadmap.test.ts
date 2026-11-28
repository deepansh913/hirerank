// Integration tests for the career roadmap engine + service.
// Covers: skill-gap statuses, generation, persistence, ownership scoping,
// progress tracking, versioned regeneration, job readiness.
import { describe, it, expect, beforeEach } from "vitest";
import {
  RoadmapServiceError,
  createManualRoadmap,
  createRoadmapFromJob,
  getRoadmap,
  getJobReadiness,
  listRoadmaps,
  updateTaskStatus,
  regenerateRoadmap,
  deleteRoadmap,
  archiveRoadmap,
  progressSummary,
} from "@/services/roadmap/service";
import { analyzeSkillGap, gapStatusLabel } from "@/services/roadmap/skill-gap";
import { generateRoadmap } from "@/services/roadmap/generator";
import { detectRoleFamily, RESOURCES } from "@/services/roadmap/catalog";
import { prisma } from "@/lib/db/prisma";
import { resetDb, createCandidate, createHr, createJob, createResume } from "../helpers";

const RESUME_TEXT = [
  "Skills: TypeScript, Node.js, PostgreSQL, Git",
  "Built and scaled REST APIs serving 2M requests per day with Node.js and PostgreSQL.",
  "Designed the schema and wrote migration tooling for PostgreSQL.",
].join("\n");

beforeEach(async () => {
  await resetDb();
});

async function seedCandidateWithResume(email = "alice@example.com") {
  const user = await createCandidate(email);
  const profileId = user.candidateProfile!.id;
  await prisma.candidateProfile.update({
    where: { id: profileId },
    data: { skills: ["TypeScript", "Node.js", "PostgreSQL", "Git"] },
  });
  await createResume(profileId, RESUME_TEXT);
  return { user, profileId };
}

describe("skill-gap analysis", () => {
  it("marks a job-required skill present in the profile as DEMONSTRATED", () => {
    const gap = analyzeSkillGap({
      candidateSkills: ["TypeScript", "Node.js"],
      requiredSkills: ["TypeScript"],
      preferredSkills: [],
    });
    expect(gap).toHaveLength(1);
    expect(gap[0].status).toBe("DEMONSTRATED");
    expect(gap[0].required).toBe(true);
  });

  it("marks a missing required skill as NOT_EVIDENCED", () => {
    const gap = analyzeSkillGap({
      candidateSkills: ["TypeScript"],
      requiredSkills: ["Kubernetes"],
      preferredSkills: [],
    });
    expect(gap[0].status).toBe("NOT_EVIDENCED");
  });

  it("marks a missing preferred skill as OPTIONAL (not NOT_EVIDENCED)", () => {
    const gap = analyzeSkillGap({
      candidateSkills: ["TypeScript"],
      requiredSkills: [],
      preferredSkills: ["Figma"],
    });
    expect(gap[0].status).toBe("OPTIONAL");
    expect(gap[0].required).toBe(false);
  });

  it("marks a related skill (same family) as PARTIAL", () => {
    // Candidate knows Docker; job requires Kubernetes — same infra family.
    const gap = analyzeSkillGap({
      candidateSkills: ["Docker"],
      requiredSkills: ["Kubernetes"],
      preferredSkills: [],
    });
    expect(gap[0].status).toBe("PARTIAL");
    expect(gap[0].related).toContain("Docker");
  });

  it("marks a listed skill with weak resume evidence as NEEDS_IMPROVEMENT", () => {
    // Skill listed in profile, but the resume only mentions it without an action verb.
    const gap = analyzeSkillGap({
      candidateSkills: ["TypeScript"],
      requiredSkills: ["TypeScript"],
      preferredSkills: [],
      resumeText: "Familiar with TypeScript syntax and basic types.",
    });
    expect(gap[0].status).toBe("NEEDS_IMPROVEMENT");
    expect(gap[0].evidence).toBeTruthy();
  });

  it("normalizes aliases so 'nodejs' matches 'Node.js'", () => {
    const gap = analyzeSkillGap({
      candidateSkills: ["nodejs"],
      requiredSkills: ["Node.js"],
      preferredSkills: [],
    });
    expect(gap[0].status).toBe("DEMONSTRATED");
  });

  it("exposes human-readable labels for every status", () => {
    expect(gapStatusLabel("DEMONSTRATED")).toBe("Demonstrated");
    expect(gapStatusLabel("NEEDS_IMPROVEMENT")).toBe("Needs improvement");
    expect(gapStatusLabel("NOT_EVIDENCED")).toBe("Not evidenced");
    expect(gapStatusLabel("OPTIONAL")).toBe("Optional");
    expect(gapStatusLabel("PARTIAL")).toBe("Partial");
  });
});

describe("roadmap generator", () => {
  it("detects role families from titles and descriptions", () => {
    expect(detectRoleFamily("Senior Backend Engineer")).toBe("backend");
    expect(detectRoleFamily("Frontend Developer with React")).toBe("frontend");
    expect(detectRoleFamily("DevOps / SRE")).toBe("devops");
    expect(detectRoleFamily("Data Engineer")).toBe("data");
    expect(detectRoleFamily("Mobile Developer (Flutter)")).toBe("mobile");
    expect(detectRoleFamily("Chief Morale Officer")).toBe("generic");
  });

  it("is deterministic: same input produces the same task keys", () => {
    const input = {
      targetRole: "Backend Engineer",
      gap: analyzeSkillGap({ candidateSkills: [], requiredSkills: ["Docker"], preferredSkills: [] }),
    };
    const a = generateRoadmap(input);
    const b = generateRoadmap(input);
    expect(a.phases.map((p) => p.tasks.map((t) => t.key))).toEqual(
      b.phases.map((p) => p.tasks.map((t) => t.key)),
    );
  });

  it("puts a gap-closing phase first when required skills are missing", () => {
    const gen = generateRoadmap({
      targetRole: "Backend Engineer",
      gap: analyzeSkillGap({ candidateSkills: [], requiredSkills: ["Docker", "Kubernetes"], preferredSkills: [] }),
    });
    expect(gen.phases[0].key).toBe("gap-focus");
    expect(gen.phases[0].tasks.map((t) => t.key)).toEqual(["gap-docker", "gap-kubernetes"]);
  });

  it("only references catalog resources that exist and are verified", () => {
    const gen = generateRoadmap({ targetRole: "Frontend Developer", gap: [] });
    for (const phase of gen.phases) {
      for (const task of phase.tasks) {
        for (const key of task.resourceKeys) {
          expect(RESOURCES[key]).toBeDefined();
          expect(RESOURCES[key].verified).toBe(true);
          expect(RESOURCES[key].url.startsWith("https://")).toBe(true);
        }
      }
    }
  });
});

describe("roadmap service", () => {
  it("creates a manual roadmap with phases, tasks and verified resources", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    expect(roadmap.source).toBe("MANUAL");
    expect(roadmap.version).toBe(1);
    expect(roadmap.phases.length).toBeGreaterThanOrEqual(4);
    const tasks = roadmap.phases.flatMap((p) => p.tasks);
    expect(tasks.length).toBeGreaterThanOrEqual(10);
    const resources = await prisma.learningResource.count({ where: { roadmapId: roadmap.id } });
    expect(resources).toBeGreaterThan(0);
    const allVerified = await prisma.learningResource.findMany({ where: { roadmapId: roadmap.id } });
    expect(allVerified.every((r) => r.verified)).toBe(true);
  });

  it("rejects a too-short target role with VALIDATION", async () => {
    const { profileId } = await seedCandidateWithResume();
    const err = await createManualRoadmap(profileId, "x").catch((e) => e);
    expect(err).toBeInstanceOf(RoadmapServiceError);
    expect((err as RoadmapServiceError).code).toBe("VALIDATION");
  });

  it("creates a job-linked roadmap with a gap analysis snapshot", async () => {
    const { profileId } = await seedCandidateWithResume();
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id, {
      requiredSkills: ["TypeScript", "Docker"],
      preferredSkills: ["AWS"],
    });
    const roadmap = await createRoadmapFromJob(profileId, job.id);
    expect(roadmap.source).toBe("JOB");
    expect(roadmap.jobId).toBe(job.id);
    expect(roadmap.phases[0].title).toBe("Close your skill gaps first"); // Docker missing → gap phase first
    const gapTaskKeys = roadmap.phases[0].tasks.map((t) => t.key);
    expect(gapTaskKeys).toContain("gap-docker");
    const gap = roadmap.gapAnalysis as unknown as { skill: string; status: string }[];
    expect(gap.find((g) => g.skill === "Docker")?.status).toBe("NOT_EVIDENCED");
    expect(gap.find((g) => g.skill === "TypeScript")?.status).toBe("DEMONSTRATED");
    expect(gap.find((g) => g.skill === "AWS")?.status).toBe("OPTIONAL");
  });

  it("is idempotent for the same job (returns the existing ACTIVE roadmap)", async () => {
    const { profileId } = await seedCandidateWithResume();
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id);
    const first = await createRoadmapFromJob(profileId, job.id);
    const second = await createRoadmapFromJob(profileId, job.id);
    expect(second.id).toBe(first.id);
  });

  it("refuses to build a roadmap from an unpublished job", async () => {
    const { profileId } = await seedCandidateWithResume();
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id, { status: "DRAFT" });
    const err = await createRoadmapFromJob(profileId, job.id).catch((e) => e);
    expect((err as RoadmapServiceError).code).toBe("NOT_FOUND");
  });

  it("denies cross-user access with NOT_FOUND", async () => {
    const { profileId } = await seedCandidateWithResume("a@example.com");
    const other = await createCandidate("b@example.com");
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    const err = await getRoadmap(other.candidateProfile!.id, roadmap.id).catch((e) => e);
    expect((err as RoadmapServiceError).code).toBe("NOT_FOUND");
  });

  it("tracks task progress and computes percent", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    const firstTask = roadmap.phases[0].tasks[0];
    const res = await updateTaskStatus(profileId, roadmap.id, firstTask.key, "DONE");
    expect(res.percent).toBeGreaterThan(0);
    const progress = await prisma.roadmapProgress.findUnique({
      where: { roadmapId_taskKey: { roadmapId: roadmap.id, taskKey: firstTask.key } },
    });
    expect(progress?.status).toBe("DONE");
    expect(progress?.completedAt).not.toBeNull();
  });

  it("rejects an invalid task status", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    const firstKey = roadmap.phases[0].tasks[0].key;
    const err = await updateTaskStatus(profileId, roadmap.id, firstKey, "BOGUS").catch((e) => e);
    expect((err as RoadmapServiceError).code).toBe("VALIDATION");
  });

  it("rejects an unknown task key with NOT_FOUND", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    const err = await updateTaskStatus(profileId, roadmap.id, "no-such-task", "DONE").catch((e) => e);
    expect((err as RoadmapServiceError).code).toBe("NOT_FOUND");
  });

  it("auto-completes the roadmap when every task is done or skipped", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    for (const phase of roadmap.phases) {
      for (const task of phase.tasks) {
        await updateTaskStatus(profileId, roadmap.id, task.key, "DONE");
      }
    }
    const updated = await prisma.careerRoadmap.findUniqueOrThrow({ where: { id: roadmap.id } });
    expect(updated.status).toBe("COMPLETED");
  });

  it("regenerates a new version that preserves completed progress", async () => {
    const { profileId } = await seedCandidateWithResume();
    const v1 = await createManualRoadmap(profileId, "Backend Engineer");
    const firstKey = v1.phases[0].tasks[0].key;
    await updateTaskStatus(profileId, v1.id, firstKey, "DONE");

    const v2 = await regenerateRoadmap(profileId, v1.id);
    expect(v2.version).toBe(2);
    expect(v2.seriesId).toBe(v1.seriesId);
    expect(v2.status).toBe("ACTIVE");

    const carried = await prisma.roadmapProgress.findUnique({
      where: { roadmapId_taskKey: { roadmapId: v2.id, taskKey: firstKey } },
    });
    expect(carried?.status).toBe("DONE");
    const taskInV2 = await prisma.roadmapTask.findFirst({
      where: { phase: { roadmapId: v2.id }, key: firstKey },
    });
    expect(taskInV2?.status).toBe("DONE");

    const old = await prisma.careerRoadmap.findUniqueOrThrow({ where: { id: v1.id } });
    expect(old.status).toBe("ARCHIVED");
  });

  it("lists only the latest version per series", async () => {
    const { profileId } = await seedCandidateWithResume();
    const v1 = await createManualRoadmap(profileId, "Backend Engineer");
    await regenerateRoadmap(profileId, v1.id);
    const list = await listRoadmaps(profileId);
    expect(list).toHaveLength(1);
    expect(list[0].version).toBe(2);
  });

  it("archives and deletes roadmaps (ownership-scoped)", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    await archiveRoadmap(profileId, roadmap.id);
    expect((await prisma.careerRoadmap.findUniqueOrThrow({ where: { id: roadmap.id } })).status).toBe("ARCHIVED");
    await deleteRoadmap(profileId, roadmap.id);
    expect(await prisma.careerRoadmap.count({ where: { id: roadmap.id } })).toBe(0);
    const err = await deleteRoadmap(profileId, "does-not-exist").catch((e) => e);
    expect((err as RoadmapServiceError).code).toBe("NOT_FOUND");
  });

  it("computes job readiness (score + gap + existing roadmap)", async () => {
    const { profileId } = await seedCandidateWithResume();
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id, {
      requiredSkills: ["TypeScript", "Node.js", "PostgreSQL"],
      preferredSkills: ["Docker"],
    });
    const readiness = await getJobReadiness(profileId, job.id);
    expect(readiness.jobFound).toBe(true);
    expect(readiness.score).not.toBeNull();
    expect(readiness.score!.overallScore).toBeGreaterThan(0);
    expect(readiness.gap.length).toBeGreaterThan(0);
    expect(readiness.existingRoadmapId).toBeNull();

    await createRoadmapFromJob(profileId, job.id);
    const readiness2 = await getJobReadiness(profileId, job.id);
    expect(readiness2.existingRoadmapId).not.toBeNull();
  });

  it("summarizes progress from a loaded roadmap", async () => {
    const { profileId } = await seedCandidateWithResume();
    const roadmap = await createManualRoadmap(profileId, "Backend Engineer");
    const loaded = await getRoadmap(profileId, roadmap.id);
    const before = progressSummary(loaded);
    expect(before.percent).toBe(0);
    await updateTaskStatus(profileId, roadmap.id, loaded.phases[0].tasks[0].key, "DONE");
    const after = progressSummary(await getRoadmap(profileId, roadmap.id));
    expect(after.done).toBe(1);
    expect(after.percent).toBeGreaterThan(0);
  });

  it("syncs CandidateSkill rows from the gap analysis", async () => {
    const { profileId } = await seedCandidateWithResume();
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id, {
      requiredSkills: ["TypeScript", "Docker"],
      preferredSkills: [],
    });
    await createRoadmapFromJob(profileId, job.id);
    const skills = await prisma.candidateSkill.findMany({ where: { candidateId: profileId } });
    const byName = new Map(skills.map((s) => [s.name, s.status]));
    expect(byName.get("TypeScript")).toBe("DEMONSTRATED");
    expect(byName.get("Docker")).toBe("NOT_EVIDENCED");
  });
});