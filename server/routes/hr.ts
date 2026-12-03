import { Router } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import {
  companySchema,
  jobSchema,
  applicationStatusSchema,
  noteSchema,
  interviewSchema,
  interviewFeedbackSchema,
} from "@/lib/validation/schemas";
import {
  changeApplicationStatus,
  scoreApplication,
  ApplicationError,
} from "@/services/applications/service";
import { audit } from "@/services/audit";
import type { ApplicationStatus } from "@/lib/types";
import { errorBody, errorStatus, json } from "../lib/http";

export const hrRouter = Router();

function fieldErrors(err: unknown): Record<string, string> | undefined {
  if (err && typeof err === "object" && "flatten" in err) {
    const flat = (err as { flatten: () => { fieldErrors: Record<string, string[]> } }).flatten();
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(flat.fieldErrors)) if (v?.[0]) out[k] = v[0];
    return out;
  }
  return undefined;
}

/** Resolves the HR user + company, or writes the auth error and returns null. */
async function hr(res: import("express").Response): Promise<{ userId: string; companyId: string } | null> {
  try {
    const r = await requireHRCompany();
    return { userId: r.session.userId, companyId: r.companyId };
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return null;
  }
}

async function getOwnedJob(jobId: string, companyId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.companyId !== companyId) return null;
  return job;
}

async function getOwnedApplication(applicationId: string, companyId: string) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: true },
  });
  if (!application || application.job.companyId !== companyId) return null;
  return application;
}

// ── Company ────────────────────────────────────────────────────────────

hrRouter.post("/company", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = companySchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  try {
    await prisma.company.update({ where: { id: me.companyId }, data: parsed.data });
    await audit({ actorId: me.userId, action: "company.updated", entityType: "Company", entityId: me.companyId });
    json(res, 200, { ok: true, message: "Company profile saved." });
  } catch (err) {
    console.error("[api] save company:", err);
    json(res, 500, { ok: false, error: "Could not save the company profile." });
  }
});

// ── Jobs ───────────────────────────────────────────────────────────────

function buildJobData(d: ReturnType<typeof jobSchema.parse>) {
  const deadline = d.deadline ? new Date(d.deadline) : null;
  if (deadline && Number.isNaN(deadline.getTime())) {
    return { error: "Invalid application deadline." as const, fieldErrors: { deadline: "Invalid date." } };
  }
  return {
    data: {
      title: d.title,
      department: d.department || null,
      description: d.description,
      responsibilities: d.responsibilities || null,
      requirements: d.requirements || null,
      benefits: d.benefits || null,
      aboutCompany: d.aboutCompany || null,
      requiredSkills: d.requiredSkills,
      preferredSkills: d.preferredSkills,
      employmentType: d.employmentType,
      workplaceType: d.workplaceType,
      experienceLevel: d.experienceLevel,
      minExperienceYears: d.minExperienceYears,
      location: d.location || null,
      salaryMin: d.salaryMin ?? null,
      salaryMax: d.salaryMax ?? null,
      currency: d.currency,
      salaryVisible: d.salaryVisible,
      openings: d.openings,
      deadline,
      status: d.status,
    },
  };
}

hrRouter.post("/jobs", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = jobSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  const d = parsed.data;
  if (d.salaryMin != null && d.salaryMax != null && d.salaryMin > d.salaryMax) {
    json(res, 400, { ok: false, error: "Minimum salary cannot be greater than maximum salary.", fieldErrors: { salaryMin: "Must be ≤ maximum salary." } });
    return;
  }
  const built = buildJobData(d);
  if ("error" in built) {
    json(res, 400, { ok: false, error: built.error, fieldErrors: built.fieldErrors });
    return;
  }
  try {
    const job = await prisma.job.create({ data: { ...built.data, companyId: me.companyId, createdById: me.userId } });
    await audit({ actorId: me.userId, action: "job.created", entityType: "Job", entityId: job.id, metadata: { status: d.status } });
    json(res, 200, { ok: true, message: "Job created." });
  } catch (err) {
    console.error("[api] create job:", err);
    json(res, 500, { ok: false, error: "Could not save the job." });
  }
});

hrRouter.patch("/jobs/:jobId", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = jobSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  const d = parsed.data;
  if (d.salaryMin != null && d.salaryMax != null && d.salaryMin > d.salaryMax) {
    json(res, 400, { ok: false, error: "Minimum salary cannot be greater than maximum salary.", fieldErrors: { salaryMin: "Must be ≤ maximum salary." } });
    return;
  }
  const built = buildJobData(d);
  if ("error" in built) {
    json(res, 400, { ok: false, error: built.error, fieldErrors: built.fieldErrors });
    return;
  }
  const existing = await getOwnedJob(req.params.jobId, me.companyId);
  if (!existing) {
    json(res, 404, { ok: false, error: "Job not found or not owned by your company." });
    return;
  }
  try {
    await prisma.job.update({ where: { id: req.params.jobId }, data: built.data });
    await audit({ actorId: me.userId, action: "job.updated", entityType: "Job", entityId: req.params.jobId, metadata: { status: d.status } });
    json(res, 200, { ok: true, message: "Job saved." });
  } catch (err) {
    console.error("[api] update job:", err);
    json(res, 500, { ok: false, error: "Could not save the job." });
  }
});

hrRouter.post("/jobs/:jobId/status", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const job = await getOwnedJob(req.params.jobId, me.companyId);
  if (!job) {
    json(res, 404, { ok: false, error: "Job not found." });
    return;
  }
  const status = String(req.body?.status ?? "");
  if (status !== "DRAFT" && status !== "PUBLISHED" && status !== "CLOSED") {
    json(res, 400, { ok: false, error: "Invalid job status." });
    return;
  }
  try {
    await prisma.job.update({ where: { id: job.id }, data: { status } });
    await audit({ actorId: me.userId, action: "job.status_changed", entityType: "Job", entityId: job.id, metadata: { status } });
    json(res, 200, { ok: true, message: `Job marked ${status.toLowerCase()}.` });
  } catch (err) {
    console.error("[api] set job status:", err);
    json(res, 500, { ok: false, error: "Could not update the job." });
  }
});

hrRouter.delete("/jobs/:jobId", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const job = await getOwnedJob(req.params.jobId, me.companyId);
  if (!job) {
    json(res, 404, { ok: false, error: "Job not found." });
    return;
  }
  try {
    await prisma.job.delete({ where: { id: job.id } });
    await audit({ actorId: me.userId, action: "job.deleted", entityType: "Job", entityId: job.id });
    json(res, 200, { ok: true, message: "Job deleted." });
  } catch (err) {
    console.error("[api] delete job:", err);
    json(res, 500, { ok: false, error: "Could not delete the job." });
  }
});

hrRouter.post("/jobs/:jobId/duplicate", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const job = await getOwnedJob(req.params.jobId, me.companyId);
  if (!job) {
    json(res, 404, { ok: false, error: "Job not found." });
    return;
  }
  try {
    const copy = await prisma.job.create({
      data: {
        companyId: me.companyId,
        createdById: me.userId,
        title: `${job.title} (copy)`,
        department: job.department,
        description: job.description,
        responsibilities: job.responsibilities,
        requirements: job.requirements,
        benefits: job.benefits,
        aboutCompany: job.aboutCompany,
        requiredSkills: job.requiredSkills as Prisma.InputJsonValue,
        preferredSkills: job.preferredSkills as Prisma.InputJsonValue,
        employmentType: job.employmentType,
        workplaceType: job.workplaceType,
        experienceLevel: job.experienceLevel,
        minExperienceYears: job.minExperienceYears,
        location: job.location,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        currency: job.currency,
        salaryVisible: job.salaryVisible,
        openings: job.openings,
        deadline: job.deadline,
        status: "DRAFT",
      },
    });
    await audit({ actorId: me.userId, action: "job.duplicated", entityType: "Job", entityId: copy.id });
    json(res, 200, { ok: true, message: "Job duplicated as a draft." });
  } catch (err) {
    console.error("[api] duplicate job:", err);
    json(res, 500, { ok: false, error: "Could not duplicate the job." });
  }
});

// ── Applications ───────────────────────────────────────────────────────

hrRouter.post("/applications/status", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = applicationStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Invalid status change." });
    return;
  }
  const { applicationId, newStatus, note } = parsed.data;
  const owned = await getOwnedApplication(applicationId, me.companyId);
  if (!owned) {
    json(res, 404, { ok: false, error: "Application not found for your company." });
    return;
  }
  try {
    await changeApplicationStatus({
      applicationId,
      newStatus: newStatus as ApplicationStatus,
      actorId: me.userId,
      note,
      scope: "HR",
    });
    await audit({ actorId: me.userId, action: "application.status_changed", entityType: "Application", entityId: applicationId, metadata: { newStatus } });
    json(res, 200, { ok: true, message: "Status updated.", applicationId });
  } catch (err) {
    if (err instanceof ApplicationError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] update application status:", err);
    json(res, 500, { ok: false, error: "Could not update the application." });
  }
});

hrRouter.post("/applications/:applicationId/notes", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Note cannot be empty." });
    return;
  }
  const { applicationId, content, noteId } = parsed.data;
  const owned = await getOwnedApplication(applicationId, me.companyId);
  if (!owned) {
    json(res, 404, { ok: false, error: "Application not found for your company." });
    return;
  }
  if (noteId) {
    const note = await prisma.candidateNote.findUnique({ where: { id: noteId } });
    if (!note || note.applicationId !== applicationId || note.authorId !== me.userId) {
      json(res, 403, { ok: false, error: "You can only edit your own notes." });
      return;
    }
    await prisma.candidateNote.update({ where: { id: noteId }, data: { content } });
  } else {
    await prisma.candidateNote.create({ data: { applicationId, authorId: me.userId, content } });
  }
  await audit({ actorId: me.userId, action: noteId ? "note.updated" : "note.created", entityType: "Application", entityId: applicationId });
  json(res, 200, { ok: true, message: "Note saved." });
});

hrRouter.delete("/applications/:applicationId/notes/:noteId", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const owned = await getOwnedApplication(req.params.applicationId, me.companyId);
  if (!owned) {
    json(res, 404, { ok: false, error: "Application not found for your company." });
    return;
  }
  const note = await prisma.candidateNote.findUnique({ where: { id: req.params.noteId } });
  if (!note || note.applicationId !== req.params.applicationId || note.authorId !== me.userId) {
    json(res, 403, { ok: false, error: "You can only delete your own notes." });
    return;
  }
  try {
    await prisma.candidateNote.delete({ where: { id: req.params.noteId } });
    json(res, 200, { ok: true, message: "Note deleted." });
  } catch (err) {
    console.error("[api] delete note:", err);
    json(res, 500, { ok: false, error: "Could not delete the note." });
  }
});

hrRouter.post("/applications/:applicationId/interviews", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = interviewSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Please provide a valid date and time.", fieldErrors: fieldErrors(parsed.error) });
    return;
  }
  const { applicationId, scheduledAt, locationOrLink, notes } = parsed.data;
  const owned = await getOwnedApplication(applicationId, me.companyId);
  if (!owned) {
    json(res, 404, { ok: false, error: "Application not found for your company." });
    return;
  }
  const when = new Date(scheduledAt);
  if (Number.isNaN(when.getTime())) {
    json(res, 400, { ok: false, error: "Invalid date." });
    return;
  }
  try {
    await prisma.interview.create({
      data: { applicationId, scheduledAt: when, locationOrLink: locationOrLink || null, notes: notes || null },
    });
    if (owned.status !== "INTERVIEW" && owned.status !== "HIRED") {
      await changeApplicationStatus({
        applicationId,
        newStatus: "INTERVIEW",
        actorId: me.userId,
        note: "Interview scheduled",
        scope: "HR",
      });
    }
    await audit({ actorId: me.userId, action: "interview.scheduled", entityType: "Application", entityId: applicationId });
    json(res, 200, { ok: true, message: "Interview scheduled and candidate notified." });
  } catch (err) {
    if (err instanceof ApplicationError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] schedule interview:", err);
    json(res, 500, { ok: false, error: "Could not schedule the interview." });
  }
});

hrRouter.post("/interviews/:interviewId/feedback", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const parsed = interviewFeedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Invalid feedback data." });
    return;
  }
  const { interviewId, feedback, status } = parsed.data;
  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: { application: { include: { job: true } } },
  });
  if (!interview || interview.application.job.companyId !== me.companyId) {
    json(res, 404, { ok: false, error: "Interview not found for your company." });
    return;
  }
  try {
    await prisma.interview.update({ where: { id: interviewId }, data: { feedback: feedback || null, status } });
    json(res, 200, { ok: true, message: "Feedback saved.", applicationId: interview.applicationId });
  } catch (err) {
    console.error("[api] save feedback:", err);
    json(res, 500, { ok: false, error: "Could not save feedback." });
  }
});

hrRouter.post("/applications/:applicationId/rescore", async (req, res) => {
  const me = await hr(res);
  if (!me) return;
  const owned = await getOwnedApplication(req.params.applicationId, me.companyId);
  if (!owned) {
    json(res, 404, { ok: false, error: "Application not found for your company." });
    return;
  }
  try {
    const result = await scoreApplication(req.params.applicationId, me.userId);
    json(res, 200, { ok: true, message: `Score recalculated: ${result.overallScore}/100 (${result.methodologyVersion}).` });
  } catch (err) {
    if (err instanceof ApplicationError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] rescore application:", err);
    json(res, 500, { ok: false, error: "Could not recalculate the score." });
  }
});