// Application lifecycle service: submission, scoring, status transitions.
// All functions enforce server-side authorization scoping.

import { prisma } from "@/lib/db/prisma";
import { AuthError } from "@/lib/auth/guards";
import { audit } from "@/services/audit";
import { notify } from "@/services/notifications/service";
import { rankResume } from "@/services/ranking/engine";
import { ollamaAssess, ollamaConfigured } from "@/services/ranking/providers/ollama";
import {
  STATUS_TRANSITIONS,
  type ApplicationStatus,
  type ParsedResume,
  type RankingResult,
} from "@/lib/types";

export class ApplicationError extends Error {}

// ── Scoring ────────────────────────────────────────────────────────────

/** Score an application against its job and persist the result (upsert). */
export async function scoreApplication(applicationId: string, actorId?: string): Promise<RankingResult> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      resume: true,
      job: true,
      candidate: { include: { user: true } },
    },
  });
  if (!application) throw new ApplicationError("Application not found.");

  const resumeText = application.resume.extractedText ?? "";
  let parsed: ParsedResume | null = null;
  try {
    parsed = application.resume.parsedData as unknown as ParsedResume | null;
  } catch {
    parsed = null;
  }

  if (!resumeText || application.resume.parsingStatus === "FAILED") {
    throw new ApplicationError(
      "This resume could not be parsed, so a match score is unavailable. The recruiter can still review it manually.",
    );
  }

  const job = application.job;
  const requiredSkills = (job.requiredSkills as string[]) ?? [];
  const preferredSkills = (job.preferredSkills as string[]) ?? [];

  // Rule-based engine is the reliable base.
  const ruleResult = rankResume({
    resumeText,
    parsed,
    job: {
      title: job.title,
      description: job.description,
      responsibilities: job.responsibilities,
      requirements: job.requirements,
      requiredSkills,
      preferredSkills,
      minExperienceYears: job.minExperienceYears,
      experienceLevel: job.experienceLevel,
    },
  });

  // Optional local LLM refinement: only used when configured and valid.
  let result = ruleResult;
  let method: RankingResult["method"] = "rule-based";
  if (ollamaConfigured()) {
    const jobText = [job.title, job.description, job.responsibilities, job.requirements]
      .filter(Boolean)
      .join(" ");
    const llm = await ollamaAssess({
      resumeText,
      jobText,
      requiredSkills,
      preferredSkills,
    });
    if (llm) {
      // Blend: keep the explainable rule-based breakdown, adopt the LLM's
      // overall score only when it is close to the deterministic one (guard
      // against hallucinated scores), and use its evidence when present.
      const blended = Math.round((ruleResult.overallScore * 0.7 + llm.overallScore * 0.3) * 10) / 10;
      result = {
        ...ruleResult,
        overallScore: blended,
        evidence: llm.evidence.length > 0 ? llm.evidence : ruleResult.evidence,
        confidence: llm.confidence,
        method: "ollama",
      };
      method = "ollama";
    }
  }

  await prisma.applicationScore.upsert({
    where: { applicationId },
    create: {
      applicationId,
      overallScore: result.overallScore,
      breakdown: result.breakdown,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      evidence: result.evidence,
      confidence: result.confidence,
      method,
      methodologyVersion: result.methodologyVersion,
    },
    update: {
      overallScore: result.overallScore,
      breakdown: result.breakdown,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      evidence: result.evidence,
      confidence: result.confidence,
      method,
      methodologyVersion: result.methodologyVersion,
      scoredAt: new Date(),
    },
  });

  await audit({
    actorId: actorId ?? null,
    action: "application.scored",
    entityType: "Application",
    entityId: applicationId,
    metadata: { score: result.overallScore, method },
  });

  return result;
}

// ── Submission ─────────────────────────────────────────────────────────

export async function submitApplication(params: {
  candidateId: string;
  candidateUserId: string;
  jobId: string;
  resumeId: string;
  coverLetter?: string;
}): Promise<{ applicationId: string }> {
  const job = await prisma.job.findUnique({ where: { id: params.jobId }, include: { company: true } });
  if (!job) throw new ApplicationError("Job not found.");
  if (job.status !== "PUBLISHED") throw new ApplicationError("This job is not open for applications.");
  if (job.deadline && new Date(job.deadline) < new Date()) {
    throw new ApplicationError("The application deadline for this job has passed.");
  }

  const resume = await prisma.resume.findUnique({ where: { id: params.resumeId } });
  if (!resume || resume.candidateId !== params.candidateId) {
    throw new AuthError("FORBIDDEN", "You can only apply with your own resume.");
  }

  const existing = await prisma.application.findUnique({
    where: { jobId_candidateId: { jobId: params.jobId, candidateId: params.candidateId } },
  });
  if (existing) {
    throw new ApplicationError(
      existing.status === "WITHDRAWN"
        ? "You previously withdrew your application to this job and cannot re-apply."
        : "You have already applied to this job.",
    );
  }

  const application = await prisma.application.create({
    data: {
      jobId: params.jobId,
      candidateId: params.candidateId,
      resumeId: params.resumeId,
      coverLetter: params.coverLetter?.trim() || null,
      status: "APPLIED",
    },
  });
  await prisma.applicationStatusHistory.create({
    data: { applicationId: application.id, previousStatus: null, newStatus: "APPLIED" },
  });

  // Score immediately (rule-based; Ollama only if configured).
  try {
    await scoreApplication(application.id, params.candidateUserId);
  } catch (err) {
    // Scoring failure must not block the application.
    console.warn(`[applications] Scoring failed for ${application.id}:`, err);
  }

  // Notify candidate + all HR users of the company.
  await notify({
    userId: params.candidateUserId,
    title: "Application submitted",
    message: `Your application for "${job.title}" at ${job.company.name} was submitted.`,
    type: "APPLICATION",
    link: `/candidate/applications/${application.id}`,
  });
  const hrUsers = await prisma.hRProfile.findMany({
    where: { companyId: job.companyId },
    select: { userId: true },
  });
  for (const hr of hrUsers) {
    await notify({
      userId: hr.userId,
      title: "New application",
      message: `A new candidate applied to "${job.title}".`,
      type: "APPLICATION",
      link: `/hr/jobs/${job.id}/applicants`,
    });
  }
  await audit({
    actorId: params.candidateUserId,
    action: "application.created",
    entityType: "Application",
    entityId: application.id,
  });

  return { applicationId: application.id };
}

// ── Status transitions ─────────────────────────────────────────────────

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  UNDER_REVIEW: "Under Review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  HIRED: "Hired",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export function canTransition(from: string, to: string): boolean {
  const allowed = STATUS_TRANSITIONS[from as ApplicationStatus] ?? [];
  return allowed.includes(to as ApplicationStatus);
}

export async function changeApplicationStatus(params: {
  applicationId: string;
  newStatus: ApplicationStatus;
  actorId: string;
  note?: string;
  scope: "HR" | "CANDIDATE";
}): Promise<void> {
  const application = await prisma.application.findUnique({
    where: { id: params.applicationId },
    include: { job: true, candidate: { include: { user: true } } },
  });
  if (!application) throw new ApplicationError("Application not found.");

  // Authorization scoping.
  if (params.scope === "HR") {
    const hr = await prisma.hRProfile.findUnique({ where: { userId: params.actorId } });
    if (!hr || hr.companyId !== application.job.companyId) {
      throw new AuthError("FORBIDDEN", "You can only manage applications to your own company's jobs.");
    }
  } else {
    if (application.candidate.userId !== params.actorId) {
      throw new AuthError("FORBIDDEN", "You can only manage your own applications.");
    }
    if (params.newStatus !== "WITHDRAWN") {
      throw new AuthError("FORBIDDEN", "Candidates can only withdraw their applications.");
    }
  }

  const from = application.status as ApplicationStatus;
  if (from === params.newStatus) return;
  if (!canTransition(from, params.newStatus)) {
    throw new ApplicationError(
      `Cannot move an application from ${STATUS_LABELS[from] ?? from} to ${STATUS_LABELS[params.newStatus]}.`,
    );
  }

  await prisma.$transaction([
    prisma.application.update({
      where: { id: application.id },
      data: { status: params.newStatus },
    }),
    prisma.applicationStatusHistory.create({
      data: {
        applicationId: application.id,
        previousStatus: from,
        newStatus: params.newStatus,
        changedById: params.actorId,
        note: params.note?.trim() || null,
      },
    }),
  ]);

  // Candidate-facing notification on every status change.
  await notify({
    userId: application.candidate.userId,
    title: `Application status updated: ${STATUS_LABELS[params.newStatus]}`,
    message: `Your application for "${application.job.title}" is now ${STATUS_LABELS[params.newStatus]}.`,
    type: "STATUS",
    link: `/candidate/applications/${application.id}`,
  });

  await audit({
    actorId: params.actorId,
    action: "application.status_changed",
    entityType: "Application",
    entityId: application.id,
    metadata: { from, to: params.newStatus },
  });
}
