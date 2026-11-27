"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany, AuthError } from "@/lib/auth/guards";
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
import type { ActionResult } from "@/actions/candidate";
import type { ApplicationStatus } from "@/lib/types";

function fieldErrors(err: unknown): Record<string, string> | undefined {
  if (err && typeof err === "object" && "flatten" in err) {
    const flat = (err as { flatten: () => { fieldErrors: Record<string, string[]> } }).flatten();
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(flat.fieldErrors)) if (v?.[0]) out[k] = v[0];
    return out;
  }
  return undefined;
}

async function getOwnedJob(jobId: string, companyId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.companyId !== companyId) return null;
  return job;
}

// ── Company ────────────────────────────────────────────────────────────

export async function saveCompany(formData: FormData): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const parsed = companySchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) {
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    }
    const d = parsed.data;
    const nameTaken = await prisma.company.findFirst({
      where: { name: d.name, NOT: { id: companyId } },
    });
    if (nameTaken) return { ok: false, error: "Another company already uses this name." };
    await prisma.company.update({
      where: { id: companyId },
      data: {
        name: d.name,
        description: d.description || null,
        website: d.website || null,
        industry: d.industry || null,
        location: d.location || null,
        size: d.size || null,
        contactEmail: d.contactEmail || null,
      },
    });
    await audit({ actorId: session.userId, action: "company.updated", entityType: "Company", entityId: companyId });
    revalidatePath("/hr/company");
    revalidatePath("/hr/dashboard");
    return { ok: true, message: "Company profile saved." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] saveCompany:", err);
    return { ok: false, error: "Could not save the company profile." };
  }
}

// ── Jobs ───────────────────────────────────────────────────────────────

export async function saveJob(formData: FormData, jobId?: string): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const parsed = jobSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) {
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    }
    const d = parsed.data;
    if (d.salaryMin != null && d.salaryMax != null && d.salaryMin > d.salaryMax) {
      return { ok: false, error: "Minimum salary cannot be greater than maximum salary.", fieldErrors: { salaryMin: "Must be ≤ maximum salary." } };
    }
    const deadline = d.deadline ? new Date(d.deadline) : null;
    if (deadline && Number.isNaN(deadline.getTime())) {
      return { ok: false, error: "Invalid application deadline.", fieldErrors: { deadline: "Invalid date." } };
    }

    const data = {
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
    };

    if (jobId) {
      const existing = await getOwnedJob(jobId, companyId);
      if (!existing) return { ok: false, error: "Job not found or not owned by your company." };
      await prisma.job.update({ where: { id: jobId }, data });
      await audit({ actorId: session.userId, action: "job.updated", entityType: "Job", entityId: jobId, metadata: { status: d.status } });
      revalidatePath("/hr/jobs");
      revalidatePath(`/hr/jobs/${jobId}`);
      return { ok: true, message: "Job saved." };
    }
    const job = await prisma.job.create({
      data: { ...data, companyId, createdById: session.userId },
    });
    await audit({ actorId: session.userId, action: "job.created", entityType: "Job", entityId: job.id, metadata: { status: d.status } });
    revalidatePath("/hr/jobs");
    return { ok: true, message: "Job created." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] saveJob:", err);
    return { ok: false, error: "Could not save the job." };
  }
}

export async function setJobStatus(jobId: string, status: "DRAFT" | "PUBLISHED" | "CLOSED"): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const job = await getOwnedJob(jobId, companyId);
    if (!job) return { ok: false, error: "Job not found." };
    if (job.status === status) return { ok: true };
    // Re-opening a closed job is allowed only back to PUBLISHED if not expired.
    if (status === "PUBLISHED" && job.deadline && new Date(job.deadline) < new Date()) {
      return { ok: false, error: "Cannot publish: the application deadline has passed. Extend the deadline first." };
    }
    await prisma.job.update({ where: { id: jobId }, data: { status } });
    await audit({ actorId: session.userId, action: `job.${status.toLowerCase()}`, entityType: "Job", entityId: jobId });
    revalidatePath("/hr/jobs");
    revalidatePath(`/hr/jobs/${jobId}`);
    revalidatePath(`/hr/jobs/${jobId}/applicants`);
    return { ok: true, message: `Job ${status.toLowerCase()}.` };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not update job status." };
  }
}

export async function deleteJob(jobId: string): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const job = await getOwnedJob(jobId, companyId);
    if (!job) return { ok: false, error: "Job not found." };
    if (job.status !== "DRAFT") {
      return { ok: false, error: "Only draft jobs can be deleted. Close published jobs instead." };
    }
    await prisma.job.delete({ where: { id: jobId } });
    await audit({ actorId: session.userId, action: "job.deleted", entityType: "Job", entityId: jobId });
    revalidatePath("/hr/jobs");
    return { ok: true, message: "Draft deleted." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not delete the job." };
  }
}

export async function duplicateJob(jobId: string): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const job = await getOwnedJob(jobId, companyId);
    if (!job) return { ok: false, error: "Job not found." };
    const copy = await prisma.job.create({
      data: {
        companyId,
        createdById: session.userId,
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
    await audit({ actorId: session.userId, action: "job.duplicated", entityType: "Job", entityId: copy.id });
    revalidatePath("/hr/jobs");
    return { ok: true, message: "Job duplicated as a draft." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not duplicate the job." };
  }
}

// ── Applications ───────────────────────────────────────────────────────

async function getOwnedApplication(applicationId: string, companyId: string) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: true },
  });
  if (!application || application.job.companyId !== companyId) return null;
  return application;
}

export async function updateApplicationStatus(formData: FormData): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const parsed = applicationStatusSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { ok: false, error: "Invalid status change." };
    const { applicationId, newStatus, note } = parsed.data;
    const owned = await getOwnedApplication(applicationId, companyId);
    if (!owned) return { ok: false, error: "Application not found for your company." };
    await changeApplicationStatus({
      applicationId,
      newStatus: newStatus as ApplicationStatus,
      actorId: session.userId,
      note,
      scope: "HR",
    });
    revalidatePath(`/hr/candidates/${applicationId}`);
    revalidatePath("/hr/pipeline");
    revalidatePath("/hr/dashboard");
    return { ok: true, message: "Status updated." };
  } catch (err) {
    if (err instanceof ApplicationError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] updateApplicationStatus:", err);
    return { ok: false, error: "Could not update the status." };
  }
}

export async function saveNote(formData: FormData): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const parsed = noteSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { ok: false, error: "Note cannot be empty." };
    const { applicationId, content, noteId } = parsed.data;
    const owned = await getOwnedApplication(applicationId, companyId);
    if (!owned) return { ok: false, error: "Application not found for your company." };
    if (noteId) {
      const note = await prisma.candidateNote.findUnique({ where: { id: noteId } });
      if (!note || note.applicationId !== applicationId || note.authorId !== session.userId) {
        return { ok: false, error: "You can only edit your own notes." };
      }
      await prisma.candidateNote.update({ where: { id: noteId }, data: { content } });
    } else {
      await prisma.candidateNote.create({
        data: { applicationId, authorId: session.userId, content },
      });
    }
    await audit({ actorId: session.userId, action: noteId ? "note.updated" : "note.created", entityType: "Application", entityId: applicationId });
    revalidatePath(`/hr/candidates/${applicationId}`);
    return { ok: true, message: "Note saved." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not save the note." };
  }
}

export async function deleteNote(noteId: string, applicationId: string): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const owned = await getOwnedApplication(applicationId, companyId);
    if (!owned) return { ok: false, error: "Application not found for your company." };
    const note = await prisma.candidateNote.findUnique({ where: { id: noteId } });
    if (!note || note.applicationId !== applicationId || note.authorId !== session.userId) {
      return { ok: false, error: "You can only delete your own notes." };
    }
    await prisma.candidateNote.delete({ where: { id: noteId } });
    revalidatePath(`/hr/candidates/${applicationId}`);
    return { ok: true, message: "Note deleted." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not delete the note." };
  }
}

export async function scheduleInterview(formData: FormData): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const parsed = interviewSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { ok: false, error: "Please provide a valid date and time.", fieldErrors: fieldErrors(parsed.error) };
    const { applicationId, scheduledAt, locationOrLink, notes } = parsed.data;
    const owned = await getOwnedApplication(applicationId, companyId);
    if (!owned) return { ok: false, error: "Application not found for your company." };
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime())) return { ok: false, error: "Invalid date." };
    await prisma.interview.create({
      data: {
        applicationId,
        scheduledAt: when,
        locationOrLink: locationOrLink || null,
        notes: notes || null,
      },
    });
    // Moving to INTERVIEW stage when scheduling.
    if (owned.status !== "INTERVIEW" && owned.status !== "HIRED") {
      await changeApplicationStatus({
        applicationId,
        newStatus: "INTERVIEW",
        actorId: session.userId,
        note: "Interview scheduled",
        scope: "HR",
      });
    }
    await audit({ actorId: session.userId, action: "interview.scheduled", entityType: "Application", entityId: applicationId });
    revalidatePath(`/hr/candidates/${applicationId}`);
    return { ok: true, message: "Interview scheduled and candidate notified." };
  } catch (err) {
    if (err instanceof ApplicationError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] scheduleInterview:", err);
    return { ok: false, error: "Could not schedule the interview." };
  }
}

export async function saveInterviewFeedback(formData: FormData): Promise<ActionResult> {
  try {
    const { companyId } = await requireHRCompany();
    const parsed = interviewFeedbackSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { ok: false, error: "Invalid feedback data." };
    const { interviewId, feedback, status } = parsed.data;
    const interview = await prisma.interview.findUnique({
      where: { id: interviewId },
      include: { application: { include: { job: true } } },
    });
    if (!interview || interview.application.job.companyId !== companyId) {
      return { ok: false, error: "Interview not found for your company." };
    }
    await prisma.interview.update({
      where: { id: interviewId },
      data: { feedback: feedback || null, status },
    });
    revalidatePath(`/hr/candidates/${interview.applicationId}`);
    return { ok: true, message: "Feedback saved." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not save feedback." };
  }
}

export async function rescoreApplication(applicationId: string): Promise<ActionResult> {
  try {
    const { session, companyId } = await requireHRCompany();
    const owned = await getOwnedApplication(applicationId, companyId);
    if (!owned) return { ok: false, error: "Application not found for your company." };
    const result = await scoreApplication(applicationId, session.userId);
    revalidatePath(`/hr/candidates/${applicationId}`);
    revalidatePath(`/hr/jobs/${owned.jobId}/applicants`);
    return { ok: true, message: `Score recalculated: ${result.overallScore}/100 (${result.methodologyVersion}).` };
  } catch (err) {
    if (err instanceof ApplicationError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not recalculate the score." };
  }
}
