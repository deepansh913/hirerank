import { describe, it, expect } from "vitest";
import { rankResume, validateWeights, getWeights, findEvidenceSnippet } from "@/services/ranking/engine";
import { DEFAULT_WEIGHTS, type ParsedResume } from "@/lib/types";

const job = {
  title: "Senior Backend Engineer",
  description: "Build backend services and APIs with Node.js and PostgreSQL. System design matters.",
  responsibilities: "Design services",
  requirements: "TypeScript, Node.js, PostgreSQL required. Docker and AWS preferred.",
  requiredSkills: ["TypeScript", "Node.js", "PostgreSQL"],
  preferredSkills: ["Docker", "AWS"],
  minExperienceYears: 3,
  experienceLevel: "SENIOR",
};

const strongResume = [
  "Jane Doe",
  "jane@example.com",
  "Summary",
  "Backend engineer with 6 years of experience building distributed systems.",
  "Skills",
  "TypeScript, Node.js, PostgreSQL, Docker, AWS, Redis, Kubernetes, GraphQL",
  "Experience",
  "Senior Engineer | Acme | 2019 - Present",
  "- Built REST APIs with Node.js and PostgreSQL serving millions of requests.",
  "- Deployed services with Docker and AWS.",
  "Projects",
  "- Analytics pipeline built with Node.js, PostgreSQL and Docker on AWS.",
].join("\n");

const weakResume = [
  "John Roe",
  "john@example.com",
  "Summary",
  "Marketing assistant with 1 year of experience in social media.",
  "Skills",
  "Excel, Communication",
].join("\n");

const parsedStrong: ParsedResume = {
  name: "Jane Doe",
  email: "jane@example.com",
  phone: null,
  location: null,
  summary: "Backend engineer with 6 years of experience.",
  skills: ["TypeScript", "Node.js", "PostgreSQL", "Docker", "AWS"],
  yearsOfExperience: 6,
  experience: [],
  education: [],
  projects: [{ name: "Analytics pipeline", description: "Node.js PostgreSQL Docker AWS", technologies: ["Node.js", "PostgreSQL", "Docker", "AWS"] }],
  certifications: [],
  languages: [],
  unknownFields: [],
};

describe("ranking engine", () => {
  it("scores a strong match much higher than a weak one", () => {
    const strong = rankResume({ resumeText: strongResume, parsed: parsedStrong, job });
    const weak = rankResume({ resumeText: weakResume, parsed: null, job });
    expect(strong.overallScore).toBeGreaterThan(70);
    expect(weak.overallScore).toBeLessThan(40);
    expect(strong.overallScore).toBeGreaterThan(weak.overallScore);
  });

  it("is deterministic for identical inputs", () => {
    const a = rankResume({ resumeText: strongResume, parsed: parsedStrong, job });
    const b = rankResume({ resumeText: strongResume, parsed: parsedStrong, job });
    expect(a).toEqual(b);
  });

  it("keeps the overall score within 0..100 and breakdown consistent", () => {
    const r = rankResume({ resumeText: strongResume, parsed: parsedStrong, job });
    expect(r.overallScore).toBeGreaterThanOrEqual(0);
    expect(r.overallScore).toBeLessThanOrEqual(100);
    const sum = Object.values(r.breakdown).reduce((s, c) => s + c.score, 0);
    expect(Math.abs(sum - r.overallScore)).toBeLessThan(0.5);
    for (const c of Object.values(r.breakdown)) {
      expect(c.score).toBeLessThanOrEqual(c.max + 1e-9);
      expect(c.score).toBeGreaterThanOrEqual(0);
    }
  });

  it("reports matched and missing skills with evidence snippets", () => {
    const r = rankResume({ resumeText: strongResume, parsed: parsedStrong, job });
    expect(r.matchedSkills).toEqual(expect.arrayContaining(["TypeScript", "Node.js", "PostgreSQL"]));
    expect(r.missingSkills).toEqual([]);
    expect(r.evidence.length).toBeGreaterThan(0);
    const ts = r.evidence.find((e) => e.skill === "TypeScript");
    expect(ts?.snippet).toContain("TypeScript");
  });

  it("lists missing required skills for the weak resume", () => {
    const r = rankResume({ resumeText: weakResume, parsed: null, job });
    expect(r.missingSkills).toEqual(expect.arrayContaining(["TypeScript", "Node.js", "PostgreSQL"]));
    expect(r.breakdown.requiredSkills.score).toBeLessThan(r.breakdown.requiredSkills.max * 0.2);
  });

  it("never scores on personal characteristics — name/photo/gender absent from input", () => {
    // The engine input only contains resume text + job data; changing the name
    // must not change the score.
    const renamed = strongResume.replace("Jane Doe", "Max Mustermann");
    const a = rankResume({ resumeText: strongResume, parsed: parsedStrong, job });
    const b = rankResume({ resumeText: renamed, parsed: { ...parsedStrong, name: "Max Mustermann" }, job });
    expect(b.overallScore).toBe(a.overallScore);
  });

  it("validateWeights rejects weights that do not sum to 100", () => {
    expect(() => validateWeights({ ...DEFAULT_WEIGHTS, requiredSkills: 50 })).toThrow(/100/);
    expect(() => validateWeights({ ...DEFAULT_WEIGHTS, requiredSkills: -1 })).toThrow();
    expect(() => validateWeights(DEFAULT_WEIGHTS)).not.toThrow();
  });

  it("getWeights returns defaults summing to 100", () => {
    const w = getWeights();
    expect(Object.values(w).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("honours custom weights passed to rankResume", () => {
    const weights = { requiredSkills: 80, preferredSkills: 0, experience: 0, roleRelevance: 20, projects: 0 };
    const r = rankResume({ resumeText: weakResume, parsed: null, job, weights });
    // No required skills matched -> required component ~0 regardless of weight.
    expect(r.breakdown.requiredSkills.score).toBe(0);
    expect(r.breakdown.requiredSkills.max).toBe(80);
  });

  it("findEvidenceSnippet returns a bounded verbatim excerpt", () => {
    const text = "lorem ipsum dolor sit amet, TypeScript dolor sit amet consectetur";
    const s = findEvidenceSnippet(text, "TypeScript");
    expect(s).toContain("TypeScript");
    expect(s!.length).toBeLessThanOrEqual(260);
    expect(findEvidenceSnippet(text, "Kotlin")).toBeNull();
  });

  it("handles empty skills lists gracefully (full marks for empty requirement)", () => {
    const r = rankResume({
      resumeText: strongResume,
      parsed: null,
      job: { ...job, requiredSkills: [], preferredSkills: [] },
    });
    expect(r.breakdown.requiredSkills.score).toBe(r.breakdown.requiredSkills.max);
    expect(r.missingSkills).toEqual([]);
  });
});
