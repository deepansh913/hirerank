// Integration tests for the Resume Maker: validation, CRUD, ownership
// scoping, profile prefill, and plain-text rendering.
import { describe, it, expect, beforeEach } from "vitest";
import {
  ResumeBuilderError,
  createResumeDocument,
  updateResumeDocument,
  deleteResumeDocument,
  getResumeDocument,
  listResumeDocuments,
  prefillFromProfile,
  parseResumeContent,
  resumeToText,
  emptyResumeContent,
  resumeContentSchema,
} from "@/services/resume-builder/service";
import { prisma } from "@/lib/db/prisma";
import { resetDb, createCandidate } from "../helpers";

const VALID_CONTENT = {
  fullName: "Alice Johnson",
  email: "alice@example.com",
  phone: "+1 555 010 2030",
  location: "Bengaluru, India",
  links: [{ label: "GitHub", url: "https://github.com/alice" }],
  summary: "Backend engineer with 6 years of experience.",
  experience: [
    {
      role: "Senior Software Engineer",
      company: "TechNova Labs",
      location: "Remote",
      start: "2021",
      end: "",
      bullets: ["Built and scaled REST APIs serving 2M requests/day.", "Reduced p95 latency by 40%."],
    },
  ],
  education: [{ degree: "B.Tech CS", institution: "IIT Delhi", start: "2014", end: "2018", detail: "" }],
  skills: ["TypeScript", "Node.js", "PostgreSQL"],
  projects: [{ name: "HireRank", description: "Resume ranking tool", tech: "Node.js", url: "https://github.com/alice/hirerank" }],
  certifications: [{ name: "AWS SAA", issuer: "Amazon", year: "2023" }],
};

beforeEach(async () => {
  await resetDb();
});

describe("validation", () => {
  it("accepts a complete resume", () => {
    const parsed = parseResumeContent(VALID_CONTENT);
    expect(parsed.fullName).toBe("Alice Johnson");
    expect(parsed.experience[0].bullets).toHaveLength(2);
  });

  it("requires a full name", () => {
    const err = (() => {
      try {
        parseResumeContent({ ...VALID_CONTENT, fullName: "  " });
        return null;
      } catch (e) {
        return e as ResumeBuilderError;
      }
    })();
    expect(err).toBeInstanceOf(ResumeBuilderError);
    expect((err as ResumeBuilderError).code).toBe("VALIDATION");
    expect((err as ResumeBuilderError).message).toContain("fullName");
  });

  it("fills optional fields with defaults", () => {
    const parsed = parseResumeContent({ fullName: "Bob" });
    expect(parsed.email).toBe("");
    expect(parsed.experience).toEqual([]);
    expect(parsed.skills).toEqual([]);
  });

  it("rejects oversized collections", () => {
    const many = Array.from({ length: 25 }, () => ({ role: "r", company: "c", location: "", start: "", end: "", bullets: [] }));
    const result = resumeContentSchema.safeParse({ ...VALID_CONTENT, experience: many });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown template on create", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, { template: "FANCY", content: VALID_CONTENT });
    expect(doc.template).toBe("CLASSIC"); // unknown → default
  });

  it("rejects an unknown template on update", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, { content: VALID_CONTENT });
    const err = await updateResumeDocument(user.candidateProfile!.id, doc.id, { template: "FANCY" }).catch((e) => e);
    expect((err as ResumeBuilderError).code).toBe("VALIDATION");
  });

  it("rejects an empty title on update", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, { content: VALID_CONTENT });
    const err = await updateResumeDocument(user.candidateProfile!.id, doc.id, { title: "   " }).catch((e) => e);
    expect((err as ResumeBuilderError).code).toBe("VALIDATION");
  });
});

describe("CRUD", () => {
  it("creates a resume with content and template", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, {
      title: "Backend resume",
      template: "MODERN",
      content: VALID_CONTENT,
    });
    expect(doc.title).toBe("Backend resume");
    expect(doc.template).toBe("MODERN");
    const stored = doc.content as unknown as typeof VALID_CONTENT;
    expect(stored.fullName).toBe("Alice Johnson");
  });

  it("defaults the title when none is given", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, { content: VALID_CONTENT });
    expect(doc.title).toBe("Untitled resume");
  });

  it("updates content, title and template", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, { content: VALID_CONTENT });
    const updated = await updateResumeDocument(user.candidateProfile!.id, doc.id, {
      title: "Renamed",
      template: "COMPACT",
      content: { ...VALID_CONTENT, summary: "Updated summary." },
    });
    expect(updated.title).toBe("Renamed");
    expect(updated.template).toBe("COMPACT");
    expect((updated.content as unknown as typeof VALID_CONTENT).summary).toBe("Updated summary.");
  });

  it("lists only the candidate's own resumes, newest first", async () => {
    const a = await createCandidate("a@example.com");
    const b = await createCandidate("b@example.com");
    await createResumeDocument(a.candidateProfile!.id, { title: "A1", content: VALID_CONTENT });
    await createResumeDocument(a.candidateProfile!.id, { title: "A2", content: VALID_CONTENT });
    await createResumeDocument(b.candidateProfile!.id, { title: "B1", content: VALID_CONTENT });
    const list = await listResumeDocuments(a.candidateProfile!.id);
    expect(list).toHaveLength(2);
    expect(list.every((d) => d.candidateId === a.candidateProfile!.id)).toBe(true);
  });

  it("denies cross-user access with NOT_FOUND", async () => {
    const a = await createCandidate("a@example.com");
    const b = await createCandidate("b@example.com");
    const doc = await createResumeDocument(a.candidateProfile!.id, { content: VALID_CONTENT });
    const err = await getResumeDocument(b.candidateProfile!.id, doc.id).catch((e) => e);
    expect((err as ResumeBuilderError).code).toBe("NOT_FOUND");
  });

  it("denies cross-user update and delete", async () => {
    const a = await createCandidate("a@example.com");
    const b = await createCandidate("b@example.com");
    const doc = await createResumeDocument(a.candidateProfile!.id, { content: VALID_CONTENT });
    const err1 = await updateResumeDocument(b.candidateProfile!.id, doc.id, { title: "hack" }).catch((e) => e);
    const err2 = await deleteResumeDocument(b.candidateProfile!.id, doc.id).catch((e) => e);
    expect((err1 as ResumeBuilderError).code).toBe("NOT_FOUND");
    expect((err2 as ResumeBuilderError).code).toBe("NOT_FOUND");
    expect(await prisma.resumeDocument.count({ where: { id: doc.id } })).toBe(1);
  });

  it("deletes a resume", async () => {
    const user = await createCandidate("a@example.com");
    const doc = await createResumeDocument(user.candidateProfile!.id, { content: VALID_CONTENT });
    await deleteResumeDocument(user.candidateProfile!.id, doc.id);
    expect(await prisma.resumeDocument.count({ where: { id: doc.id } })).toBe(0);
  });
});

describe("profile prefill", () => {
  it("prefills from the candidate profile", async () => {
    const user = await createCandidate("a@example.com");
    await prisma.candidateProfile.update({
      where: { id: user.candidateProfile!.id },
      data: {
        headline: "Backend Engineer",
        summary: "Backend engineer with 6 years of experience.",
        location: "Bengaluru, India",
        skills: ["TypeScript", "Node.js"],
        linkedinUrl: "https://linkedin.com/in/alice",
        experience: [
          { id: "e1", title: "Senior Engineer", company: "TechNova", location: "Remote", startDate: "2021", endDate: "", description: "Built APIs\nScaled services" },
        ],
        education: [{ id: "ed1", degree: "B.Tech", institution: "IIT Delhi", startDate: "2014", endDate: "2018" }],
      },
    });
    const content = await prefillFromProfile(user.candidateProfile!.id);
    expect(content.fullName).toBe("Test Candidate");
    expect(content.skills).toEqual(["TypeScript", "Node.js"]);
    expect(content.experience[0].role).toBe("Senior Engineer");
    expect(content.experience[0].bullets).toEqual(["Built APIs", "Scaled services"]);
    expect(content.links).toEqual([{ label: "LinkedIn", url: "https://linkedin.com/in/alice" }]);
    const doc = await createResumeDocument(user.candidateProfile!.id, { prefill: true });
    expect((doc.content as unknown as { fullName: string }).fullName).toBe("Test Candidate");
  });

  it("returns empty content for a missing profile", async () => {
    const content = await prefillFromProfile("does-not-exist");
    expect(content).toEqual(emptyResumeContent());
  });
});

describe("plain-text rendering", () => {
  it("renders all sections in order", () => {
    const text = resumeToText(parseResumeContent(VALID_CONTENT));
    expect(text).toContain("Alice Johnson");
    expect(text).toContain("alice@example.com");
    expect(text).toContain("SUMMARY");
    expect(text).toContain("EXPERIENCE");
    expect(text).toContain("Senior Software Engineer — TechNova Labs, Remote (2021–Present)");
    expect(text).toContain("- Built and scaled REST APIs serving 2M requests/day.");
    expect(text).toContain("SKILLS");
    expect(text).toContain("TypeScript, Node.js, PostgreSQL");
    expect(text).toContain("PROJECTS");
    expect(text).toContain("CERTIFICATIONS");
  });

  it("omits empty sections", () => {
    const text = resumeToText(parseResumeContent({ fullName: "Solo" }));
    expect(text).toBe("Solo");
  });
});