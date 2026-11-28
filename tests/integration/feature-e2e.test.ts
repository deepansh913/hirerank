// End-to-end feature tests: new API route handlers (auth + rate limits),
// cross-feature integration (roadmap ↔ copilot ↔ portfolio ↔ jobs), and
// regression checks that the pre-existing flows still work.
import { describe, it, expect, beforeEach, vi } from "vitest";

// Route handlers read the session via next/headers cookies(), which only
// exists inside a real request. In this harness we stub it with an empty
// cookie store so unauthenticated requests resolve to "no session" (401).
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, getAll: () => [], set: () => {}, has: () => false }),
  headers: async () => new Map(),
}));

import { GET as healthGET } from "@/app/api/health/route";
import { GET as statusGET } from "@/app/api/assistant/status/route";
import { POST as chatPOST } from "@/app/api/assistant/chat/route";
import { registerCandidate, login, AuthServiceError } from "@/services/auth/service";
import { submitApplication, scoreApplication, changeApplicationStatus } from "@/services/applications/service";
import { parseResumeText } from "@/services/resume/parsing/parse";
import { toCsv } from "@/lib/security/csv";
import { rankResume } from "@/services/ranking/engine";
import { createRoadmapFromJob, getJobReadiness } from "@/services/roadmap/service";
import { chatTurn } from "@/services/assistant/service";
import { buildCandidateContext } from "@/services/assistant/context";
import { addProject, verifyProject, parseGitHubRepoUrl, PortfolioServiceError } from "@/services/portfolio/service";
import { prisma } from "@/lib/db/prisma";
import { resetDb, createCandidate, createHr, createJob, createResume, TEST_PASSWORD } from "../helpers";

function jsonRequest(body: unknown, ip = "10.0.0.1"): Request {
  return new Request("http://localhost/api/assistant/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

beforeEach(async () => {
  await resetDb();
  delete process.env.OLLAMA_BASE_URL;
  delete process.env.OLLAMA_MODEL;
});

describe("new API routes", () => {
  it("GET /api/health still reports ok", async () => {
    const res = await healthGET();
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
  });

  it("GET /api/assistant/status requires authentication (401)", async () => {
    const res = await statusGET(new Request("http://localhost/api/assistant/status", { headers: { "x-forwarded-for": "10.0.0.2" } }));
    expect(res.status).toBe(401);
  });

  it("POST /api/assistant/chat requires authentication (401)", async () => {
    const res = await chatPOST(jsonRequest({ mode: "MENTOR", message: "hi" }, "10.0.0.3"));
    expect(res.status).toBe(401);
  });

  it("POST /api/assistant/chat rate-limits bursts per IP (429)", async () => {
    let saw429 = false;
    for (let i = 0; i < 32; i++) {
      const res = await chatPOST(jsonRequest({ mode: "MENTOR", message: "hi" }, "10.0.0.4"));
      if (res.status === 429) {
        saw429 = true;
        break;
      }
    }
    expect(saw429).toBe(true);
  });

  it("GET /api/assistant/status rate-limits bursts per IP (429)", async () => {
    let saw429 = false;
    for (let i = 0; i < 32; i++) {
      const res = await statusGET(new Request("http://localhost/api/assistant/status", { headers: { "x-forwarded-for": "10.0.0.5" } }));
      if (res.status === 429) {
        saw429 = true;
        break;
      }
    }
    expect(saw429).toBe(true);
  });
});

describe("cross-feature integration", () => {
  it("a job roadmap shows up in the copilot's own-data context", async () => {
    const user = await createCandidate("a@example.com");
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id, { title: "Senior Backend Engineer" });
    const profileId = user.candidateProfile!.id;
    await createRoadmapFromJob(profileId, job.id);
    const ctx = await buildCandidateContext(profileId);
    expect(ctx).toContain("Senior Backend Engineer roadmap");
  });

  it("portfolio projects appear in the copilot context with their tech stack", async () => {
    const user = await createCandidate("a@example.com");
    const profileId = user.candidateProfile!.id;
    await addProject(profileId, {
      title: "Order API",
      description: "A REST API",
      repoUrl: "https://github.com/example/order-api",
      techStack: ["TypeScript", "PostgreSQL"],
    });
    const ctx = await buildCandidateContext(profileId);
    expect(ctx).toContain("Order API");
    expect(ctx).toContain("TypeScript");
  });

  it("job readiness + roadmap creation are consistent (idempotent link)", async () => {
    const user = await createCandidate("a@example.com");
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id);
    const profileId = user.candidateProfile!.id;
    await createResume(profileId, "Skills: TypeScript, Node.js\nBuilt APIs with Node.js and TypeScript.");
    const before = await getJobReadiness(profileId, job.id);
    expect(before.existingRoadmapId).toBeNull();
    const roadmap = await createRoadmapFromJob(profileId, job.id);
    const after = await getJobReadiness(profileId, job.id);
    expect(after.existingRoadmapId).toBe(roadmap.id);
  });

  it("a full chat turn on a fresh candidate persists an honest fallback", async () => {
    const user = await createCandidate("a@example.com");
    const events: string[] = [];
    for await (const ev of chatTurn({ candidateId: user.candidateProfile!.id, mode: "JOB_MATCH", rawMessage: "What should I apply to?" })) {
      events.push(ev.type);
    }
    expect(events).toContain("delta");
    expect(events).toContain("done");
    const conv = await prisma.chatConversation.findFirstOrThrow({});
    expect(conv.mode).toBe("JOB_MATCH");
    expect(conv.title).not.toBe("New conversation");
  });
});

describe("portfolio engine", () => {
  it("parses GitHub repo URLs and rejects non-GitHub URLs", () => {
    expect(parseGitHubRepoUrl("https://github.com/owner/repo")).toEqual({ owner: "owner", repo: "repo" });
    expect(parseGitHubRepoUrl("https://gitlab.com/owner/repo")).toBeNull();
    expect(parseGitHubRepoUrl("not a url")).toBeNull();
  });

  it("never marks a project verified without fetching the repo", async () => {
    const user = await createCandidate("a@example.com");
    const project = await addProject(user.candidateProfile!.id, {
      title: "Unverified thing",
      repoUrl: "https://github.com/definitely/not-a-real-repo-xyz-123",
    });
    expect(project.verified).toBe(false);
    const err = await verifyProject(user.candidateProfile!.id, project.id).catch((e) => e);
    expect(err).toBeInstanceOf(PortfolioServiceError);
    const still = await prisma.candidateProject.findUniqueOrThrow({ where: { id: project.id } });
    expect(still.verified).toBe(false); // stays unverified when the fetch fails
  });

  it("rejects a non-GitHub repository link at creation", async () => {
    const user = await createCandidate("a@example.com");
    const err = await addProject(user.candidateProfile!.id, { title: "Bad link", repoUrl: "https://example.com/x" }).catch((e) => e);
    expect((err as PortfolioServiceError).code).toBe("VALIDATION");
  });
});

describe("existing flows still work (regression)", () => {
  it("auth: register + login + wrong password", async () => {
    await registerCandidate({ name: "Alice", email: "alice@example.com", password: TEST_PASSWORD });
    const session = await login("alice@example.com", TEST_PASSWORD, "CANDIDATE");
    expect(session.userId).toBeTruthy();
    const err = await login("alice@example.com", "wrong-password", "CANDIDATE").catch((e) => e);
    expect(err).toBeInstanceOf(AuthServiceError);
    expect((err as AuthServiceError).code).toBe("INVALID_CREDENTIALS");
  });

  it("applications: submit → score → pipeline transition", async () => {
    const user = await createCandidate("a@example.com");
    const hr = await createHr("hr@acme.io", "Acme");
    const job = await createJob(hr.hrProfile!.companyId, hr.id);
    const resume = await createResume(user.candidateProfile!.id, "Skills: TypeScript, Node.js, PostgreSQL\nBuilt APIs with Node.js.");
    const app = await submitApplication({
      candidateId: user.candidateProfile!.id,
      candidateUserId: user.id,
      jobId: job.id,
      resumeId: resume.id,
    });
    await scoreApplication(app.applicationId, user.id);
    await changeApplicationStatus({ applicationId: app.applicationId, newStatus: "UNDER_REVIEW", actorId: hr.id, scope: "HR" });
    const updated = await prisma.application.findUniqueOrThrow({ where: { id: app.applicationId } });
    expect(updated.status).toBe("UNDER_REVIEW");
    const score = await prisma.applicationScore.findUniqueOrThrow({ where: { applicationId: app.applicationId } });
    expect(score.overallScore).toBeGreaterThan(0);
  });

  it("resume parsing and CSV export are unchanged", () => {
    const parsed = parseResumeText("Skills: TypeScript, Node.js\nBuilt APIs with Node.js and TypeScript.");
    expect(parsed.skills).toContain("TypeScript");
    const csv = toCsv(["Name", "Score"], [["=cmd()", 91.9]]);
    expect(csv).toContain("'=cmd()"); // formula-injection-safe
    expect(csv.split("\r\n")[0]).toBe("Name,Score");
  });

  it("ranking engine is deterministic for identical input", () => {
    const input = {
      resumeText: "Skills: TypeScript, Node.js\nBuilt APIs with Node.js and TypeScript.",
      parsed: null,
      job: {
        title: "Backend Engineer",
        description: "Build APIs",
        requiredSkills: ["TypeScript", "Node.js"],
        preferredSkills: ["Docker"],
        minExperienceYears: 2,
        experienceLevel: "MID",
      },
    };
    const a = rankResume(input);
    const b = rankResume(input);
    expect(a.overallScore).toBe(b.overallScore);
    expect(a.methodologyVersion).toBe("rule-based-v1");
  });
});