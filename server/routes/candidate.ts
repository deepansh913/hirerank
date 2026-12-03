import { Router } from "express";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import {
  profileSchema,
  parsedResumeCorrectionSchema,
  applySchema,
} from "@/lib/validation/schemas";
import { deleteResumeFile } from "@/lib/storage/files";
import {
  submitApplication,
  changeApplicationStatus,
  ApplicationError,
} from "@/services/applications/service";
import { audit } from "@/services/audit";
import type { ParsedResume } from "@/lib/types";
import { errorBody, errorStatus, json } from "../lib/http";

export const candidateRouter = Router();

function fieldErrors(err: unknown): Record<string, string> | undefined {
  if (err && typeof err === "object" && "flatten" in err) {
    const flat = (err as { flatten: () => { fieldErrors: Record<string, string[]> } }).flatten();
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(flat.fieldErrors)) if (v?.[0]) out[k] = v[0];
    return out;
  }
  return undefined;
}

function parseJsonArray<T>(raw: unknown, fallback: T[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

/** Resolves the candidate + user id, or writes the auth error and returns null. */
async function candidate(res: import("express").Response): Promise<{ candidateId: string; userId: string } | null> {
  try {
    const r = await requireCandidateProfile();
    return { candidateId: r.candidateId, userId: r.session.userId };
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return null;
  }
}

// POST /profile — save the candidate's profile.
candidateRouter.post("/profile", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  const d = parsed.data;
  try {
    await prisma.$transaction([
      prisma.user.update({ where: { id: me.userId }, data: { name: d.name } }),
      prisma.candidateProfile.update({
        where: { id: me.candidateId },
        data: {
          phone: d.phone || null,
          location: d.location || null,
          headline: d.headline || null,
          summary: d.summary || null,
          linkedinUrl: d.linkedinUrl || null,
          githubUrl: d.githubUrl || null,
          portfolioUrl: d.portfolioUrl || null,
          skills: d.skills,
          preferredJobTitles: d.preferredJobTitles,
          preferredLocations: d.preferredLocations,
          preferredEmploymentTypes: d.preferredEmploymentTypes,
          expectedSalaryMin: d.expectedSalaryMin ?? null,
          expectedSalaryMax: d.expectedSalaryMax ?? null,
          experience: parseJsonArray(d.experience, []),
          education: parseJsonArray(d.education, []),
          projects: parseJsonArray(d.projects, []),
          certifications: parseJsonArray(d.certifications, []),
          languages: parseJsonArray(d.languages, []),
          achievements: parseJsonArray(d.achievements, []),
        },
      }),
    ]);
    await audit({ actorId: me.userId, action: "profile.updated", entityType: "CandidateProfile", entityId: me.candidateId });
    json(res, 200, { ok: true, message: "Profile saved." });
  } catch (err) {
    console.error("[api] save profile:", err);
    json(res, 500, { ok: false, error: "Something went wrong while saving your profile." });
  }
});

// GET /profile/completion — profile completion percentage from real data.
candidateRouter.get("/profile/completion", async (_req, res) => {
  const me = await candidate(res);
  if (!me) return;
  const profile = await prisma.candidateProfile.findUnique({ where: { id: me.candidateId } });
  if (!profile) {
    json(res, 200, { ok: true, percent: 0 });
    return;
  }
  const count = (v: unknown) => (Array.isArray(v) ? v.length : 0);
  const checks: boolean[] = [
    Boolean(profile.phone),
    Boolean(profile.location),
    Boolean(profile.headline),
    Boolean(profile.summary),
    count(profile.skills) >= 3,
    count(profile.experience) >= 1,
    count(profile.education) >= 1,
    count(profile.projects) >= 1,
    Boolean(profile.linkedinUrl || profile.githubUrl || profile.portfolioUrl),
    (await prisma.resume.count({ where: { candidateId: me.candidateId } })) >= 1,
  ];
  const percent = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  json(res, 200, { ok: true, percent });
});

// ── Resumes ────────────────────────────────────────────────────────────

candidateRouter.post("/resumes/:resumeId/delete", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  const resume = await prisma.resume.findUnique({ where: { id: req.params.resumeId } });
  if (!resume || resume.candidateId !== me.candidateId) {
    json(res, 404, { ok: false, error: "Resume not found." });
    return;
  }
  const usedInApplications = await prisma.application.count({ where: { resumeId: resume.id } });
  if (usedInApplications > 0) {
    json(res, 400, { ok: false, error: "This resume is attached to existing applications and cannot be deleted." });
    return;
  }
  try {
    await deleteResumeFile(resume.storagePath);
    await prisma.resume.delete({ where: { id: resume.id } });
    const remaining = await prisma.resume.findFirst({
      where: { candidateId: me.candidateId },
      orderBy: { createdAt: "desc" },
    });
    if (remaining && !remaining.isDefault) {
      await prisma.resume.update({ where: { id: remaining.id }, data: { isDefault: true } });
    }
    json(res, 200, { ok: true, message: "Resume deleted." });
  } catch (err) {
    console.error("[api] delete resume:", err);
    json(res, 500, { ok: false, error: "Could not delete the resume." });
  }
});

candidateRouter.post("/resumes/:resumeId/default", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  const resume = await prisma.resume.findUnique({ where: { id: req.params.resumeId } });
  if (!resume || resume.candidateId !== me.candidateId) {
    json(res, 404, { ok: false, error: "Resume not found." });
    return;
  }
  try {
    await prisma.$transaction([
      prisma.resume.updateMany({ where: { candidateId: me.candidateId }, data: { isDefault: false } }),
      prisma.resume.update({ where: { id: resume.id }, data: { isDefault: true } }),
    ]);
    json(res, 200, { ok: true, message: "Default resume updated." });
  } catch (err) {
    console.error("[api] set default resume:", err);
    json(res, 500, { ok: false, error: "Could not update the default resume." });
  }
});

candidateRouter.post("/resumes/:resumeId/correct", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  const resume = await prisma.resume.findUnique({ where: { id: req.params.resumeId } });
  if (!resume || resume.candidateId !== me.candidateId) {
    json(res, 404, { ok: false, error: "Resume not found." });
    return;
  }
  const parsed = parsedResumeCorrectionSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Invalid data.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  const d = parsed.data;
  const current = (resume.parsedData as unknown as ParsedResume | null) ?? ({} as ParsedResume);
  const updated: ParsedResume = {
    ...current,
    name: d.name || current.name,
    email: d.email || current.email,
    phone: d.phone || current.phone,
    location: d.location || current.location,
    summary: d.summary || current.summary,
    skills: d.skills.length > 0 ? d.skills : current.skills,
    yearsOfExperience: d.yearsOfExperience ?? current.yearsOfExperience,
    certifications: d.certifications.length > 0 ? d.certifications : current.certifications,
    languages: d.languages.length > 0 ? d.languages : current.languages,
  };
  try {
    await prisma.resume.update({ where: { id: req.params.resumeId }, data: { parsedData: updated } });
    json(res, 200, { ok: true, message: "Extracted information updated." });
  } catch (err) {
    console.error("[api] correct resume:", err);
    json(res, 500, { ok: false, error: "Could not save corrections." });
  }
});

// ── Jobs / applications ────────────────────────────────────────────────

candidateRouter.post("/jobs/:jobId/save", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  try {
    const existing = await prisma.savedJob.findUnique({
      where: { candidateId_jobId: { candidateId: me.candidateId, jobId: req.params.jobId } },
    });
    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      json(res, 200, { ok: true, message: "Removed from saved jobs." });
      return;
    }
    await prisma.savedJob.create({ data: { candidateId: me.candidateId, jobId: req.params.jobId } });
    json(res, 200, { ok: true, message: "Job saved." });
  } catch (err) {
    console.error("[api] toggle save job:", err);
    json(res, 500, { ok: false, error: "Could not update saved jobs." });
  }
});

candidateRouter.post("/jobs/apply", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  const parsed = applySchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Please choose a resume to apply with.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  try {
    await submitApplication({
      candidateId: me.candidateId,
      candidateUserId: me.userId,
      jobId: parsed.data.jobId,
      resumeId: parsed.data.resumeId,
      coverLetter: parsed.data.coverLetter,
    });
    json(res, 200, { ok: true, message: "Application submitted!" });
  } catch (err) {
    if (err instanceof ApplicationError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] apply to job:", err);
    json(res, 500, { ok: false, error: "Could not submit your application." });
  }
});

candidateRouter.post("/applications/:applicationId/withdraw", async (req, res) => {
  const me = await candidate(res);
  if (!me) return;
  try {
    await changeApplicationStatus({
      applicationId: req.params.applicationId,
      newStatus: "WITHDRAWN",
      actorId: me.userId,
      scope: "CANDIDATE",
    });
    json(res, 200, { ok: true, message: "Application withdrawn." });
  } catch (err) {
    if (err instanceof ApplicationError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] withdraw application:", err);
    json(res, 500, { ok: false, error: "Could not withdraw the application." });
  }
});