// Unit tests for the 100-point ATS Resume Audit (pure function).
import { describe, it, expect } from "vitest";
import { auditResumeText, detectSkills, atsBand } from "@/services/ats/audit";

const GOOD_RESUME = [
  "Alice Johnson",
  "alice@example.com | +1 555 010 2030 | Bengaluru, India",
  "linkedin.com/in/alice | github.com/alice",
  "",
  "Summary",
  "Backend engineer with 6 years building distributed systems and REST APIs.",
  "",
  "Experience",
  "Senior Software Engineer, TechNova Labs, 2021 - Present",
  "- Built and scaled REST APIs serving 2M requests per day, reducing p95 latency by 40%.",
  "- Designed the PostgreSQL schema and automated deployments with Docker and CI/CD.",
  "- Led a team of 4 engineers and delivered 3 major releases on schedule.",
  "- Architected an event pipeline processing 500k messages/hour with 99.95% uptime.",
  "- Mentored 6 junior engineers through code review and pairing sessions.",
  "- Migrated 12 legacy services to Kubernetes, cutting infrastructure cost by 30%.",
  "- Implemented observability with dashboards and alerts, reducing MTTR by 50%.",
  "- Collaborated with product and design to ship 20+ features each quarter.",
  "- Optimized hot-path queries, improving database CPU utilization by 25%.",
  "- Established coding standards and automated release tooling for the org.",
  "- Represented the team in architecture reviews and incident postmortems.",
  "- Drove the adoption of trunk-based development across 5 product teams.",
  "- Reduced cloud spend by 18% through rightsizing and scheduled scaling.",
  "- Built internal CLI tooling adopted by 40+ engineers company-wide.",
  "- Partnered with SRE on on-call rotations and blameless postmortems.",
  "- Documented architecture decisions in ADRs for the engineering org.",
  "- Interviewed 30+ candidates and mentored 2 through their internships.",
  "",
  "Education",
  "B.Tech Computer Science, IIT Delhi, 2014 - 2018",
  "",
  "Skills",
  "TypeScript, Node.js, PostgreSQL, Redis, Docker, Kubernetes, AWS, GraphQL, Git, CI/CD",
  "",
  "Projects",
  "- HireRank: resume ranking tool built with Node.js, PostgreSQL and Docker.",
  "- Realtime Chat: WebSockets chat application with Redis pub/sub and Kubernetes.",
  "",
  "Certifications",
  "- AWS Certified Solutions Architect, Amazon, 2023",
].join("\n");

describe("auditResumeText", () => {
  it("scores a complete, quantified resume highly", () => {
    const audit = auditResumeText(GOOD_RESUME);
    expect(audit.total).toBeGreaterThanOrEqual(90);
    expect(atsBand(audit.total).label).toBe("Excellent");
    // Only the (cosmetic) length tip may fire — contact, sections, skills,
    // impact and clarity must all be clean.
    const nonLengthTips = audit.tips.filter((t) => !/word/i.test(t));
    expect(nonLengthTips).toHaveLength(0);
  });

  it("returns 0 with a guidance tip for empty input", () => {
    const audit = auditResumeText("   ");
    expect(audit.total).toBe(0);
    expect(audit.wordCount).toBe(0);
    expect(audit.tips[0]).toMatch(/Upload or paste/);
  });

  it("awards full contact points only when email, phone and a profile link exist", () => {
    const withAll = auditResumeText("a@b.com 555-010-2030 linkedin.com/in/x Experience Skills Education Projects");
    expect(withAll.breakdown[0]).toEqual({ label: "Contact Details", score: 15, max: 15 });
    const withNone = auditResumeText("Experience Skills Education Projects");
    expect(withNone.breakdown[0].score).toBe(0);
    expect(withNone.tips.join(" ")).toMatch(/email address/);
    expect(withNone.tips.join(" ")).toMatch(/phone number/);
    expect(withNone.tips.join(" ")).toMatch(/LinkedIn or GitHub/);
  });

  it("awards section points for each standard heading and tips for missing ones", () => {
    const full = auditResumeText("Experience Education Skills Projects");
    expect(full.breakdown[1]).toEqual({ label: "Standard Sections", score: 25, max: 25 });
    const partial = auditResumeText("Experience only");
    expect(partial.breakdown[1].score).toBe(8);
    expect(partial.tips.join(" ")).toMatch(/Education/);
    expect(partial.tips.join(" ")).toMatch(/Skills/);
  });

  it("caps skills breadth at 15 and tips when below 12", () => {
    const many = auditResumeText("TypeScript Node.js PostgreSQL Redis Docker Kubernetes AWS GraphQL React Vue Angular Experience Skills");
    expect(many.breakdown[2].score).toBe(15);
    const few = auditResumeText("TypeScript only");
    expect(few.breakdown[2].score).toBe(2);
    expect(few.tips.join(" ")).toMatch(/Detected 1 recognized skills/);
  });

  it("rewards quantified impact and action verbs", () => {
    const audit = auditResumeText(
      "Built a service that reduced latency by 40%, increased throughput 3x, improved reliability 2x and saved $2M. Engineered and scaled the platform.",
    );
    expect(audit.breakdown[3].score).toBe(20); // capped (4 metrics + 5 verbs)
    const weak = auditResumeText("Worked on some things with the team.");
    expect(weak.breakdown[3].score).toBe(0);
    expect(weak.tips.join(" ")).toMatch(/Quantify achievements/);
    expect(weak.tips.join(" ")).toMatch(/action verbs/);
  });

  it("scores length: ideal 350–800 words earns full marks", () => {
    const ideal = auditResumeText(Array.from({ length: 500 }, (_, i) => `word${i}`).join(" "));
    expect(ideal.breakdown[4].score).toBe(10);
    const short = auditResumeText("too short");
    expect(short.breakdown[4].score).toBe(4);
    expect(short.tips.join(" ")).toMatch(/short/);
    const long = auditResumeText(Array.from({ length: 1000 }, (_, i) => `word${i}`).join(" "));
    expect(long.breakdown[4].score).toBe(7);
    expect(long.tips.join(" ")).toMatch(/Ideal ATS length/);
  });

  it("penalizes first-person wording and decorative symbols", () => {
    const weak = auditResumeText("I am responsible for the work. My responsibilities included helping.");
    expect(weak.breakdown[5].score).toBe(9); // 15 - 6
    expect(weak.tips.join(" ")).toMatch(/first-person/);
    const symbols = auditResumeText("Skills: TypeScript ★★★ ■■■ ●●●");
    expect(symbols.breakdown[5].score).toBe(11); // 15 - 4
    expect(symbols.tips.join(" ")).toMatch(/decorative symbols/);
  });

  it("never exceeds 100 or drops below 0", () => {
    const max = auditResumeText(GOOD_RESUME);
    expect(max.total).toBeLessThanOrEqual(100);
    const min = auditResumeText("x");
    expect(min.total).toBeGreaterThanOrEqual(0);
  });

  it("is deterministic", () => {
    expect(auditResumeText(GOOD_RESUME)).toEqual(auditResumeText(GOOD_RESUME));
  });

  it("counts words correctly", () => {
    expect(auditResumeText("one two three").wordCount).toBe(3);
  });
});

describe("detectSkills", () => {
  it("finds dictionary skills with word boundaries", () => {
    const found = detectSkills("Experience with TypeScript, Node.js and PostgreSQL.");
    expect(found).toContain("TypeScript");
    expect(found).toContain("Node.js");
    expect(found).toContain("PostgreSQL");
  });

  it("does not match inside other words", () => {
    expect(detectSkills("Golangish typescriptlike")).not.toContain("Go");
    expect(detectSkills("Golangish typescriptlike")).not.toContain("TypeScript");
  });

  it("returns an empty list for text with no known skills", () => {
    expect(detectSkills("nothing to see here")).toEqual([]);
  });
});

describe("atsBand", () => {
  it("bands the total score", () => {
    expect(atsBand(90).label).toBe("Excellent");
    expect(atsBand(85).variant).toBe("success");
    expect(atsBand(75).label).toBe("Good");
    expect(atsBand(70).variant).toBe("warning");
    expect(atsBand(40).label).toBe("Needs work");
    expect(atsBand(40).variant).toBe("destructive");
  });
});