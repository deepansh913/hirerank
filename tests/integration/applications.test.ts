// Integration tests for the application lifecycle: submission, automatic
// scoring, notifications, authorization scoping, and status transitions.
import { describe, it, expect, beforeEach } from "vitest";
import {
  submitApplication,
  changeApplicationStatus,
  canTransition,
  ApplicationError,
} from "@/services/applications/service";
import { AuthError } from "@/lib/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { resetDb, createCandidate, createHr, createJob, createResume } from "../helpers";

const RESUME_TEXT = [
  "John Smith",
  "john@example.com",
  "Skills",
  "TypeScript, Node.js, PostgreSQL, Docker, AWS",
  "Experience",
  "Backend Engineer | Acme Corp | 2019 - Present",
  "Built REST APIs with Node.js and PostgreSQL. Deployed with Docker on AWS.",
].join("\n");

async function setup() {
  const candidate = await createCandidate("cand@example.com", "John Smith");
  const hr = await createHr("hr@acme.io", "Acme Corp");
  const companyId = hr.hrProfile!.companyId;
  const job = await createJob(companyId, hr.id);
  const resume = await createResume(candidate.candidateProfile!.id, RESUME_TEXT);
  return { candidate, hr, companyId, job, resume };
}

async function catchErr(p: Promise<unknown>): Promise<Error & { code?: string }> {
  return (await p.catch((e: unknown) => e)) as Error & { code?: string };
}

beforeEach(async () => {
  await resetDb();
});

describe("submitApplication", () => {
  it("creates the application, auto-scores it, and notifies candidate + HR", async () => {
    const { candidate, hr, job, resume } = await setup();
    const { applicationId } = await submitApplication({
      candidateId: candidate.candidateProfile!.id,
      candidateUserId: candidate.id,
      jobId: job.id,
      resumeId: resume.id,
      coverLetter: "I would love to join.",
    });

    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { score: true, statusHistory: true },
    });
    expect(app).not.toBeNull();
    expect(app!.status).toBe("APPLIED");
    expect(app!.coverLetter).toBe("I would love to join.");
    expect(app!.statusHistory).toHaveLength(1);
    expect(app!.statusHistory[0].newStatus).toBe("APPLIED");

    // Auto-scored with the rule-based engine.
    expect(app!.score).not.toBeNull();
    expect(app!.score!.overallScore).toBeGreaterThan(0);
    expect(app!.score!.overallScore).toBeLessThanOrEqual(100);
    expect(app!.score!.method).toBe("rule-based");
    expect(app!.score!.matchedSkills).toEqual(
      expect.arrayContaining(["TypeScript", "Node.js", "PostgreSQL"]),
    );
    expect(app!.score!.evidence.length).toBeGreaterThan(0);
    expect(app!.score!.breakdown.requiredSkills.score).toBeGreaterThan(0);
    expect(app!.score!.breakdown.requiredSkills.max).toBe(40); // default weight

    // Notifications: one for the candidate, one for the HR user.
    const candNotes = await prisma.notification.findMany({ where: { userId: candidate.id } });
    const hrNotes = await prisma.notification.findMany({ where: { userId: hr.id } });
    expect(candNotes).toHaveLength(1);
    expect(hrNotes).toHaveLength(1);
    expect(hrNotes[0].link).toBe(`/hr/jobs/${job.id}/applicants`);
  });

  it("rejects a duplicate application", async () => {
    const { candidate, job, resume } = await setup();
    const params = {
      candidateId: candidate.candidateProfile!.id,
      candidateUserId: candidate.id,
      jobId: job.id,
      resumeId: resume.id,
    };
    await submitApplication(params);
    const err = await catchErr(submitApplication(params));
    expect(err).toBeInstanceOf(ApplicationError);
    expect(err.message).toMatch(/already applied/i);
  });

  it("blocks re-applying after a withdrawal (unique job+candidate)", async () => {
    const { candidate, job, resume } = await setup();
    const { applicationId } = await submitApplication({
      candidateId: candidate.candidateProfile!.id,
      candidateUserId: candidate.id,
      jobId: job.id,
      resumeId: resume.id,
    });
    await changeApplicationStatus({
      applicationId,
      newStatus: "WITHDRAWN",
      actorId: candidate.id,
      scope: "CANDIDATE",
    });
    const err = await catchErr(
      submitApplication({
        candidateId: candidate.candidateProfile!.id,
        candidateUserId: candidate.id,
        jobId: job.id,
        resumeId: resume.id,
      }),
    );
    expect(err).toBeInstanceOf(ApplicationError);
    expect(err.message).toMatch(/withdrew/i);
  });

  it("rejects applying with someone else's resume (FORBIDDEN)", async () => {
    const { candidate, job } = await setup();
    const other = await createCandidate("other@example.com", "Other");
    const otherResume = await createResume(other.candidateProfile!.id, RESUME_TEXT);
    const err = await catchErr(
      submitApplication({
        candidateId: candidate.candidateProfile!.id,
        candidateUserId: candidate.id,
        jobId: job.id,
        resumeId: otherResume.id,
      }),
    );
    expect(err).toBeInstanceOf(AuthError);
    expect((err as AuthError).code).toBe("FORBIDDEN");
  });

  it("rejects applying to a non-published job", async () => {
    const { candidate, companyId, hr, resume } = await setup();
    const draft = await createJob(companyId, hr.id, { status: "DRAFT", title: "Draft Role" });
    const err = await catchErr(
      submitApplication({
        candidateId: candidate.candidateProfile!.id,
        candidateUserId: candidate.id,
        jobId: draft.id,
        resumeId: resume.id,
      }),
    );
    expect(err).toBeInstanceOf(ApplicationError);
    expect(err.message).toMatch(/not open/i);
  });

  it("rejects applying after the deadline", async () => {
    const { candidate, companyId, hr, resume } = await setup();
    const expired = await createJob(companyId, hr.id, {
      title: "Expired Role",
      deadline: new Date(Date.now() - 86_400_000),
    });
    const err = await catchErr(
      submitApplication({
        candidateId: candidate.candidateProfile!.id,
        candidateUserId: candidate.id,
        jobId: expired.id,
        resumeId: resume.id,
      }),
    );
    expect(err).toBeInstanceOf(ApplicationError);
    expect(err.message).toMatch(/deadline/i);
  });
});

describe("changeApplicationStatus", () => {
  async function appliedApp() {
    const ctx = await setup();
    const { applicationId } = await submitApplication({
      candidateId: ctx.candidate.candidateProfile!.id,
      candidateUserId: ctx.candidate.id,
      jobId: ctx.job.id,
      resumeId: ctx.resume.id,
    });
    return { ...ctx, applicationId };
  }

  it("lets the owning HR move APPLIED -> SHORTLISTED and records history + notification", async () => {
    const { candidate, hr, applicationId } = await appliedApp();
    await changeApplicationStatus({
      applicationId,
      newStatus: "SHORTLISTED",
      actorId: hr.id,
      scope: "HR",
      note: "Strong match",
    });
    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { statusHistory: { orderBy: { createdAt: "asc" } } },
    });
    expect(app!.status).toBe("SHORTLISTED");
    expect(app!.statusHistory.map((h) => h.newStatus)).toEqual(["APPLIED", "SHORTLISTED"]);
    expect(app!.statusHistory[1].changedById).toBe(hr.id);
    expect(app!.statusHistory[1].note).toBe("Strong match");
    const notes = await prisma.notification.findMany({
      where: { userId: candidate.id, type: "STATUS" },
    });
    expect(notes).toHaveLength(1);
  });

  it("forbids HR from another company (FORBIDDEN)", async () => {
    const { applicationId } = await appliedApp();
    const otherHr = await createHr("hr@other.io", "Other Corp");
    const err = await catchErr(
      changeApplicationStatus({
        applicationId,
        newStatus: "SHORTLISTED",
        actorId: otherHr.id,
        scope: "HR",
      }),
    );
    expect(err).toBeInstanceOf(AuthError);
    expect((err as AuthError).code).toBe("FORBIDDEN");
  });

  it("lets the candidate withdraw but not change to other statuses", async () => {
    const { candidate, applicationId } = await appliedApp();
    const err = await catchErr(
      changeApplicationStatus({
        applicationId,
        newStatus: "REJECTED",
        actorId: candidate.id,
        scope: "CANDIDATE",
      }),
    );
    expect(err).toBeInstanceOf(AuthError);
    expect((err as AuthError).code).toBe("FORBIDDEN");

    await changeApplicationStatus({
      applicationId,
      newStatus: "WITHDRAWN",
      actorId: candidate.id,
      scope: "CANDIDATE",
    });
    const app = await prisma.application.findUnique({ where: { id: applicationId } });
    expect(app!.status).toBe("WITHDRAWN");
  });

  it("forbids another candidate from withdrawing (FORBIDDEN)", async () => {
    const { applicationId } = await appliedApp();
    const stranger = await createCandidate("stranger@example.com", "Stranger");
    const err = await catchErr(
      changeApplicationStatus({
        applicationId,
        newStatus: "WITHDRAWN",
        actorId: stranger.id,
        scope: "CANDIDATE",
      }),
    );
    expect(err).toBeInstanceOf(AuthError);
    expect((err as AuthError).code).toBe("FORBIDDEN");
  });

  it("rejects invalid transitions (APPLIED -> HIRED, and terminal HIRED -> APPLIED)", async () => {
    const { hr, applicationId } = await appliedApp();
    const err1 = await catchErr(
      changeApplicationStatus({ applicationId, newStatus: "HIRED", actorId: hr.id, scope: "HR" }),
    );
    expect(err1).toBeInstanceOf(ApplicationError);

    await changeApplicationStatus({ applicationId, newStatus: "SHORTLISTED", actorId: hr.id, scope: "HR" });
    await changeApplicationStatus({ applicationId, newStatus: "HIRED", actorId: hr.id, scope: "HR" });
    const err2 = await catchErr(
      changeApplicationStatus({ applicationId, newStatus: "APPLIED", actorId: hr.id, scope: "HR" }),
    );
    expect(err2).toBeInstanceOf(ApplicationError);
    expect(err2.message).toMatch(/cannot move/i);
  });
});

describe("canTransition", () => {
  it("matches the STATUS_TRANSITIONS map", () => {
    expect(canTransition("APPLIED", "WITHDRAWN")).toBe(true);
    expect(canTransition("APPLIED", "HIRED")).toBe(false);
    expect(canTransition("SHORTLISTED", "HIRED")).toBe(true);
    expect(canTransition("HIRED", "APPLIED")).toBe(false);
    expect(canTransition("REJECTED", "APPLIED")).toBe(false);
    expect(canTransition("WITHDRAWN", "APPLIED")).toBe(false);
  });
});
