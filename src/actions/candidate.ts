"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { profileSchema, parsedResumeCorrectionSchema, applySchema } from "@/lib/validation/schemas";
import { deleteResumeFile } from "@/lib/storage/files";
import { submitApplication, changeApplicationStatus, ApplicationError } from "@/services/applications/service";
import { audit } from "@/services/audit";
import type { ParsedResume } from "@/lib/types";

export type ActionResult =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

function fieldErrors(err: unknown): Record<string, string> | undefined {
  if (err && typeof err === "object" && "flatten" in err) {
    const flat = (err as { flatten: () => { fieldErrors: Record<string, string[]> } }).flatten();
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(flat.fieldErrors)) if (v?.[0]) out[k] = v[0];
    return out;
  }
  return undefined;
}

function parseJsonArray<T>(raw: string, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

// ── Profile ────────────────────────────────────────────────────────────

export async function saveProfile(formData: FormData): Promise<ActionResult> {
  try {
    const { session, candidateId } = await requireCandidateProfile();
    const raw = Object.fromEntries(formData.entries());
    const parsed = profileSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    }
    const d = parsed.data;

    await prisma.$transaction([
      prisma.user.update({ where: { id: session.userId }, data: { name: d.name } }),
      prisma.candidateProfile.update({
        where: { id: candidateId },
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
    await audit({ actorId: session.userId, action: "profile.updated", entityType: "CandidateProfile", entityId: candidateId });
    revalidatePath("/candidate/profile");
    revalidatePath("/candidate/dashboard");
    return { ok: true, message: "Profile saved." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] saveProfile:", err);
    return { ok: false, error: "Something went wrong while saving your profile." };
  }
}

/** Compute profile completion percentage from real data. */
export async function getProfileCompletion(candidateId: string): Promise<number> {
  const profile = await prisma.candidateProfile.findUnique({ where: { id: candidateId } });
  if (!profile) return 0;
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
    (await prisma.resume.count({ where: { candidateId } })) >= 1,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

// ── Resumes ────────────────────────────────────────────────────────────

export async function deleteResume(resumeId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const resume = await prisma.resume.findUnique({ where: { id: resumeId } });
    if (!resume || resume.candidateId !== candidateId) {
      return { ok: false, error: "Resume not found." };
    }
    const usedInApplications = await prisma.application.count({ where: { resumeId } });
    if (usedInApplications > 0) {
      return { ok: false, error: "This resume is attached to existing applications and cannot be deleted." };
    }
    await deleteResumeFile(resume.storagePath);
    await prisma.resume.delete({ where: { id: resumeId } });
    // Promote another resume to default if needed.
    const remaining = await prisma.resume.findFirst({ where: { candidateId }, orderBy: { createdAt: "desc" } });
    if (remaining && !remaining.isDefault) {
      await prisma.resume.update({ where: { id: remaining.id }, data: { isDefault: true } });
    }
    revalidatePath("/candidate/resumes");
    return { ok: true, message: "Resume deleted." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] deleteResume:", err);
    return { ok: false, error: "Could not delete the resume." };
  }
}

export async function setDefaultResume(resumeId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const resume = await prisma.resume.findUnique({ where: { id: resumeId } });
    if (!resume || resume.candidateId !== candidateId) return { ok: false, error: "Resume not found." };
    await prisma.$transaction([
      prisma.resume.updateMany({ where: { candidateId }, data: { isDefault: false } }),
      prisma.resume.update({ where: { id: resumeId }, data: { isDefault: true } }),
    ]);
    revalidatePath("/candidate/resumes");
    return { ok: true, message: "Default resume updated." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not update the default resume." };
  }
}

export async function correctParsedResume(resumeId: string, formData: FormData): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const resume = await prisma.resume.findUnique({ where: { id: resumeId } });
    if (!resume || resume.candidateId !== candidateId) return { ok: false, error: "Resume not found." };
    const parsed = parsedResumeCorrectionSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { ok: false, error: "Invalid data.", fieldErrors: fieldErrors(parsed.error) };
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
    await prisma.resume.update({ where: { id: resumeId }, data: { parsedData: updated } });
    revalidatePath(`/candidate/resumes`);
    return { ok: true, message: "Extracted information updated." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] correctParsedResume:", err);
    return { ok: false, error: "Could not save corrections." };
  }
}

// ── Jobs / applications ────────────────────────────────────────────────

export async function toggleSaveJob(jobId: string): Promise<ActionResult> {
  try {
    const { candidateId } = await requireCandidateProfile();
    const existing = await prisma.savedJob.findUnique({
      where: { candidateId_jobId: { candidateId, jobId } },
    });
    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      revalidatePath("/candidate/saved-jobs");
      return { ok: true, message: "Removed from saved jobs." };
    }
    await prisma.savedJob.create({ data: { candidateId, jobId } });
    revalidatePath("/candidate/saved-jobs");
    return { ok: true, message: "Job saved." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not update saved jobs." };
  }
}

export async function applyToJob(formData: FormData): Promise<ActionResult> {
  try {
    const { session, candidateId } = await requireCandidateProfile();
    const parsed = applySchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) return { ok: false, error: "Please choose a resume to apply with.", fieldErrors: fieldErrors(parsed.error) };
    const result = await submitApplication({
      candidateId,
      candidateUserId: session.userId,
      jobId: parsed.data.jobId,
      resumeId: parsed.data.resumeId,
      coverLetter: parsed.data.coverLetter,
    });
    revalidatePath("/candidate/applications");
    revalidatePath("/candidate/dashboard");
    revalidatePath("/candidate/jobs");
    return { ok: true, message: "Application submitted!" };
  } catch (err) {
    if (err instanceof ApplicationError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] applyToJob:", err);
    return { ok: false, error: "Could not submit your application." };
  }
}

export async function withdrawApplication(applicationId: string): Promise<ActionResult> {
  try {
    const { session } = await requireCandidateProfile();
    await changeApplicationStatus({
      applicationId,
      newStatus: "WITHDRAWN",
      actorId: session.userId,
      scope: "CANDIDATE",
    });
    revalidatePath("/candidate/applications");
    revalidatePath("/candidate/dashboard");
    return { ok: true, message: "Application withdrawn." };
  } catch (err) {
    if (err instanceof ApplicationError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message };
    return { ok: false, error: "Could not withdraw the application." };
  }
}
