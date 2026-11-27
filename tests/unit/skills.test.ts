import { describe, it, expect } from "vitest";
import { normalizeSkill, normalizeSkillList, skillsEqual, SKILL_DICTIONARY } from "@/services/ranking/skills";

describe("skill normalization", () => {
  it("maps common aliases to canonical skills", () => {
    expect(normalizeSkill("nodejs")).toBe("Node.js");
    expect(normalizeSkill("NodeJS")).toBe("Node.js");
    expect(normalizeSkill("k8s")).toBe("Kubernetes");
    expect(normalizeSkill("postgres")).toBe("PostgreSQL");
    expect(normalizeSkill("ReactJS")).toBe("React");
    expect(normalizeSkill("golang")).toBe("Go");
    expect(normalizeSkill("scikit learn")).toBe("scikit-learn");
  });

  it("keeps canonical names as-is", () => {
    expect(normalizeSkill("TypeScript")).toBe("TypeScript");
    expect(normalizeSkill("AWS")).toBe("AWS");
  });

  it("returns cleaned custom skills and rejects junk", () => {
    expect(normalizeSkill("  Quantum   Computing ")).toBe("Quantum Computing");
    expect(normalizeSkill("")).toBeNull();
    expect(normalizeSkill("x")).toBe("x"); // short but non-empty passes through
    expect(normalizeSkill("a".repeat(100))).toBeNull();
  });

  it("normalizeSkillList dedupes by canonical form", () => {
    const out = normalizeSkillList(["nodejs", "Node.js", "NODE.JS", "React", "react"]);
    expect(out).toEqual(["Node.js", "React"]);
  });

  it("skillsEqual is canonical and case-insensitive", () => {
    expect(skillsEqual("k8s", "Kubernetes")).toBe(true);
    expect(skillsEqual("NodeJS", "node.js")).toBe(true);
    expect(skillsEqual("Python", "Java")).toBe(false);
  });

  it("dictionary has no duplicate canonical entries", () => {
    const lower = SKILL_DICTIONARY.map((s) => s.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });
});
