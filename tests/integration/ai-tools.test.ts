// Integration tests for the recruiter AI tools (interview questions + email
// drafter): company scoping, honest offline fallback, validation.
import { describe, it, expect, beforeEach } from "vitest";
import {
  AiToolError,
  draftCandidateEmail,
  generateInterviewQuestions,
  EMAIL_PURPOSES,
  PURPOSE_LABEL,
} from "@/services/ai/tools";
import { submitApplication } from "@/services/applications/service";
import { prisma } from "@/lib/db/prisma";
import { resetDb, createCandidate, createHr, createJob, createResume } from "../helpers";

const RESUME_TEXT = "Skills: TypeScript, Node.js, PostgreSQL\nBuilt and scaled REST APIs with Node.js and TypeScript.";

beforeEach(async () => {
  await resetDb();
  // No provider configured in tests → the honest deterministic fallback.
  delete process.env.GEMINI_API_KEY;
  delete process.env.OLLAMA_BASE_URL;
  delete process.env.OLLAMA_MODEL;
});

async function seedApplication() {
  const candidate = await createCandidate("alice@example.com", "Alice Johnson");
  const hr = await createHr("hr@acme.io", "Acme");
  const otherHr = await createHr("hr@other.io", "Other Co");
  const job = await createJob(hr.hrProfile!.companyId, hr.id, {
    title: "Backend Engineer",
    requiredSkills: ["TypeScript", "Node.js", "Docker"],
    preferredSkills: ["AWS"],
  });
  const resume = await createResume(candidate.candidateProfile!.id, RESUME_TEXT);
  const app = await submitApplication({
    candidateId: candidate.candidateProfile!.id,
    candidateUserId: candidate.id,
    jobId: job.id,
    resumeId: resume.id,
  });
  return { app, hr, otherHr, job };
}

describe("scoping", () => {
  it("generates questions for the owning company's application", async () => {
    const { app, hr } = await seedApplication();
    const result = await generateInterviewQuestions(hr.id, app.applicationId);
    expect(result.provider).toBe("FALLBACK");
    expect(result.text).toContain("AI is offline");
    expect(result.text).toContain("Backend Engineer");
  });

  it("denies cross-company access with NOT_FOUND (questions)", async () => {
    const { app, otherHr } = await seedApplication();
    const err = await generateInterviewQuestions(otherHr.id, app.applicationId).catch((e) => e);
    expect((err as AiToolError).code).toBe("NOT_FOUND");
  });

  it("denies cross-company access with NOT_FOUND (email)", async () => {
    const { app, otherHr } = await seedApplication();
    const err = await draftCandidateEmail(otherHr.id, app.applicationId, "REJECTION").catch((e) => e);
    expect((err as AiToolError).code).toBe("NOT_FOUND");
  });

  it("returns NOT_FOUND for an unknown application", async () => {
    const { hr } = await seedApplication();
    const err = await generateInterviewQuestions(hr.id, "does-not-exist").catch((e) => e);
    expect((err as AiToolError).code).toBe("NOT_FOUND");
  });

  it("returns NOT_FOUND for an HR user without a company profile", async () => {
    const { app } = await seedApplication();
    const { hashPassword } = await import("@/lib/auth/password");
    const lonely = await prisma.user.create({
      data: { name: "No Company", email: "lonely@acme.io", passwordHash: await hashPassword("Password123"), role: "HR" },
    });
    const err = await generateInterviewQuestions(lonely.id, app.applicationId).catch((e) => e);
    expect((err as AiToolError).code).toBe("NOT_FOUND");
  });
});

describe("interview questions (offline fallback)", () => {
  it("derives questions from the job's required skills", async () => {
    const { app, hr } = await seedApplication();
    const result = await generateInterviewQuestions(hr.id, app.applicationId);
    expect(result.text).toMatch(/1\. \*\*Describe a project where you used TypeScript/);
    expect(result.text).toMatch(/Node\.js/);
    expect(result.text).toMatch(/Look for:/);
  });

  it("includes behavioral and closing questions", async () => {
    const { app, hr } = await seedApplication();
    const result = await generateInterviewQuestions(hr.id, app.applicationId);
    expect(result.text).toMatch(/debugged a hard production problem/);
    expect(result.text).toMatch(/disagreed with a teammate/);
    expect(result.text).toMatch(/What questions do you have/);
  });

  it("asks about missing skills when the score has gaps", async () => {
    const { app, hr } = await seedApplication();
    // Docker is required but absent from the resume → a gap question appears.
    const result = await generateInterviewQuestions(hr.id, app.applicationId);
    expect(result.text).toMatch(/Docker/);
    expect(result.text).toMatch(/get up to speed/);
  });

  it("labels itself as rule-based, never as AI output", async () => {
    const { app, hr } = await seedApplication();
    const result = await generateInterviewQuestions(hr.id, app.applicationId);
    expect(result.text).toContain("not model output");
    expect(result.model).toBeNull();
  });
});

describe("email drafter (offline fallback)", () => {
  it("rejects an invalid purpose", async () => {
    const { app, hr } = await seedApplication();
    const err = await draftCandidateEmail(hr.id, app.applicationId, "HACK").catch((e) => e);
    expect((err as AiToolError).code).toBe("VALIDATION");
  });

  it("drafts a rejection email with subject and candidate first name", async () => {
    const { app, hr } = await seedApplication();
    const result = await draftCandidateEmail(hr.id, app.applicationId, "REJECTION");
    expect(result.text).toContain("AI is offline");
    expect(result.text).toContain("**Subject:** Update on your application for Backend Engineer");
    expect(result.text).toContain("Hi Alice,");
    expect(result.text).toContain("Acme");
  });

  it("drafts an interview invitation", async () => {
    const { app, hr } = await seedApplication();
    const result = await draftCandidateEmail(hr.id, app.applicationId, "INTERVIEW_INVITE");
    expect(result.text).toContain("Interview invitation");
    expect(result.text).toContain("time slots");
  });

  it("drafts an offer", async () => {
    const { app, hr } = await seedApplication();
    const result = await draftCandidateEmail(hr.id, app.applicationId, "OFFER");
    expect(result.text).toContain("pleasure to offer you");
  });

  it("drafts a follow-up", async () => {
    const { app, hr } = await seedApplication();
    const result = await draftCandidateEmail(hr.id, app.applicationId, "FOLLOW_UP");
    expect(result.text).toContain("still under active review");
  });

  it("labels the template as rule-based", async () => {
    const { app, hr } = await seedApplication();
    const result = await draftCandidateEmail(hr.id, app.applicationId, "FOLLOW_UP");
    expect(result.provider).toBe("FALLBACK");
    expect(result.text).toContain("rule-based template");
  });
});

describe("purposes", () => {
  it("defines four purposes with labels", () => {
    expect(EMAIL_PURPOSES).toHaveLength(4);
    for (const p of EMAIL_PURPOSES) {
      expect(PURPOSE_LABEL[p].length).toBeGreaterThan(4);
    }
  });
});