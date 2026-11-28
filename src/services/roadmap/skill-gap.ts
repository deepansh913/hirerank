// Skill-gap analysis: compares a job's required/preferred skills against the
// candidate's own profile skills (and optional resume text for evidence).
//
// Statuses (validated in src/lib/types.ts):
//   DEMONSTRATED      — skill is in the profile AND resume evidence shows an action verb
//   NEEDS_IMPROVEMENT — skill is listed but resume evidence shows no concrete achievement
//   PARTIAL           — no exact match, but a closely related skill exists (same family)
//   NOT_EVIDENCED     — required skill, nothing in the profile
//   OPTIONAL          — preferred skill, nothing in the profile

import { normalizeSkill, normalizeSkillList, skillsEqual } from "@/services/ranking/skills";
import { findEvidenceSnippet, snippetIsDemonstrated } from "@/services/ranking/engine";
import type { SkillGapItem, SkillGapStatus } from "@/lib/types";

// Curated "related skill" families — used to detect PARTIAL matches.
const RELATED_GROUPS: string[][] = [
  ["Docker", "Kubernetes", "AWS", "Azure", "Google Cloud", "Terraform", "CI/CD", "Linux", "Nginx", "Serverless", "Lambda", "GitHub Actions", "Jenkins", "GitLab CI"],
  ["PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Elasticsearch", "SQL", "Oracle", "DynamoDB", "Cassandra"],
  ["React", "Next.js", "Vue", "Angular", "Svelte", "Redux", "HTML", "CSS", "Tailwind CSS", "Sass", "React Native", "Flutter"],
  ["Node.js", "Express", "NestJS", "Django", "Flask", "FastAPI", "Spring", "Spring Boot", ".NET", "ASP.NET", "Laravel", "Ruby on Rails"],
  ["JavaScript", "TypeScript"],
  ["Jest", "Vitest", "Cypress", "Playwright", "Testing", "Unit Testing", "TDD", "Selenium"],
  ["Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "scikit-learn", "NLP", "Computer Vision", "Pandas", "NumPy", "Data Analysis"],
  ["Android", "iOS"],
  ["Git"],
  ["Security", "OWASP", "OAuth", "JWT", "Penetration Testing"],
  ["GraphQL", "REST APIs", "gRPC", "WebSockets"],
  ["System Design", "Microservices", "Distributed Systems", "Data Structures", "Algorithms"],
];

const GROUP_INDEX: Map<string, number> = new Map();
RELATED_GROUPS.forEach((group, gi) => {
  for (const skill of group) GROUP_INDEX.set(skill.toLowerCase(), gi);
});

function groupOf(canonicalSkill: string): number {
  return GROUP_INDEX.get(canonicalSkill.toLowerCase()) ?? -1;
}

export function analyzeSkillGap(params: {
  candidateSkills: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  resumeText?: string | null;
}): SkillGapItem[] {
  const candidate = normalizeSkillList(params.candidateSkills);
  const items: SkillGapItem[] = [];
  const seen = new Set<string>();

  const consider = (raw: string, required: boolean) => {
    const skill = normalizeSkill(raw);
    if (!skill) return;
    const key = skill.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    const exact = candidate.find((c) => skillsEqual(c, skill));
    const evidence = params.resumeText ? findEvidenceSnippet(params.resumeText, skill) : null;

    let status: SkillGapStatus;
    let related: string[] = [];
    if (exact) {
      status =
        evidence && !snippetIsDemonstrated(evidence) ? "NEEDS_IMPROVEMENT" : "DEMONSTRATED";
    } else {
      const g = groupOf(skill);
      if (g >= 0) {
        related = candidate.filter((c) => groupOf(c) === g);
      }
      status = related.length > 0 ? "PARTIAL" : required ? "NOT_EVIDENCED" : "OPTIONAL";
    }

    items.push({ skill, required, status, evidence, related });
  };

  for (const s of params.requiredSkills) consider(s, true);
  for (const s of params.preferredSkills) consider(s, false);
  return items;
}

/** Human-readable label for a gap status. */
export function gapStatusLabel(status: SkillGapStatus): string {
  switch (status) {
    case "DEMONSTRATED":
      return "Demonstrated";
    case "PARTIAL":
      return "Partial";
    case "NEEDS_IMPROVEMENT":
      return "Needs improvement";
    case "NOT_EVIDENCED":
      return "Not evidenced";
    case "OPTIONAL":
      return "Optional";
  }
}
