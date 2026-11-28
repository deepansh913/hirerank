// Explainable, deterministic resume-ranking engine.
//
// Fairness by design: the engine only ever looks at skills, experience,
// role-relevant keywords and project evidence extracted from the resume
// text. It never scores on name, photo, age, gender, nationality, or any
// other personal characteristic. Scores are decision-support indicators,
// not hiring decisions.

import {
  DEFAULT_WEIGHTS,
  METHODOLOGY_VERSION,
  type ConfidenceLevel,
  type EvidenceItem,
  type ParsedResume,
  type RankingResult,
  type ScoreBreakdown,
  type ScoreComponent,
  type ScoringWeights,
} from "@/lib/types";
import { clamp } from "@/lib/utils";
import { normalizeSkillList, skillsEqual } from "@/services/ranking/skills";

export interface RankJobInput {
  title: string;
  description: string;
  responsibilities?: string | null;
  requirements?: string | null;
  requiredSkills: string[];
  preferredSkills: string[];
  minExperienceYears: number;
  experienceLevel: string;
}

export interface RankInput {
  resumeText: string;
  parsed: ParsedResume | null;
  job: RankJobInput;
  weights?: Partial<ScoringWeights>;
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "you", "your", "our", "we", "are", "will", "this", "that", "from", "have", "has",
  "job", "role", "team", "work", "working", "experience", "ability", "strong", "excellent", "good", "knowledge",
  "skills", "skill", "years", "year", "including", "such", "etc", "who", "whom", "their", "them", "they", "all",
  "any", "can", "may", "must", "should", "into", "over", "under", "about", "between", "through", "during", "per",
  "via", "using", "use", "used", "within", "across", "well", "also", "more", "most", "other", "some", "only",
  "than", "then", "when", "where", "which", "while", "what", "both", "each", "few", "off", "out", "own", "same",
  "too", "very", "just", "because", "but", "not", "nor", "once", "here", "there", "these", "those", "provide",
  "providing", "candidate", "candidates", "company", "opportunity", "join", "looking", "seeking", "ideal",
]);

const ACTION_VERBS = [
  "built", "build", "developed", "develop", "designed", "design", "implemented", "implement", "led", "lead",
  "created", "create", "architected", "architect", "shipped", "ship", "deployed", "deploy", "managed", "manage",
  "engineered", "engineer", "owned", "delivered", "deliver", "improved", "optimized", "scaled", "launched",
  "wrote", "automated", "integrated", "migrated", "reduced", "increased",
];

/** Validate that weights are non-negative and sum to exactly 100. */
export function validateWeights(weights: ScoringWeights): void {
  for (const [k, v] of Object.entries(weights)) {
    if (typeof v !== "number" || Number.isNaN(v) || v < 0 || v > 100) {
      throw new Error(`Invalid weight for "${k}": must be a number between 0 and 100.`);
    }
  }
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  if (Math.abs(total - 100) > 0.001) {
    throw new Error(`Scoring weights must add up to 100 (got ${total}).`);
  }
}

/** Configurable weights: defaults, optionally overridden by RANKING_WEIGHTS env JSON. */
export function getWeights(): ScoringWeights {
  const raw = process.env.RANKING_WEIGHTS;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<ScoringWeights>;
      const merged = { ...DEFAULT_WEIGHTS, ...parsed };
      validateWeights(merged);
      return merged;
    } catch (err) {
      console.warn(
        `[ranking] Ignoring invalid RANKING_WEIGHTS env value: ${err instanceof Error ? err.message : err}`,
      );
    }
  }
  return { ...DEFAULT_WEIGHTS };
}

function wordBoundaryRegex(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, "i");
}

function skillInText(text: string, skill: string): boolean {
  return wordBoundaryRegex(skill).test(text);
}

/** Find a verbatim snippet of the resume around the first mention of a skill. */
export function findEvidenceSnippet(text: string, skill: string, radius = 110): string | null {
  const re = wordBoundaryRegex(skill);
  const m = re.exec(text);
  if (!m) return null;
  const start = Math.max(0, m.index - radius);
  const end = Math.min(text.length, m.index + m[0].length + radius);
  const snippet = text.slice(start, end).replace(/\s+/g, " ").trim();
  return snippet.length > 0 ? `…${snippet}…` : null;
}

function isDemonstrated(snippet: string | null): boolean {
  if (!snippet) return false;
  const lower = snippet.toLowerCase();
  return ACTION_VERBS.some((v) => lower.includes(v));
}

/** Exported for the skill-gap analyzer: does this evidence snippet show an action verb? */
export function snippetIsDemonstrated(snippet: string | null): boolean {
  return isDemonstrated(snippet);
}

function significantTerms(text: string): string[] {
  const terms = new Set<string>();
  for (const raw of text.toLowerCase().split(/[^a-z0-9+#]+/)) {
    if (raw.length >= 4 && !STOPWORDS.has(raw)) terms.add(raw);
  }
  return [...terms];
}

function component(score: number, max: number, detail: string): ScoreComponent {
  return { score: clamp(Math.round(score * 10) / 10, 0, max), max, detail };
}

/**
 * Compute an explainable 0–100 match score between a resume and a job.
 * Pure function — deterministic for the same inputs.
 */
export function rankResume(input: RankInput): RankingResult {
  const weights = { ...getWeights(), ...(input.weights ?? {}) };
  validateWeights(weights);

  const text = input.resumeText ?? "";
  const parsed = input.parsed;
  const job = input.job;

  const requiredSkills = normalizeSkillList(job.requiredSkills ?? []);
  const preferredSkills = normalizeSkillList(job.preferredSkills ?? []);

  // ── Required skills (40) ────────────────────────────────────────────
  const matchedRequired: string[] = [];
  const missingRequired: string[] = [];
  for (const skill of requiredSkills) {
    if (skillInText(text, skill) || (parsed?.skills ?? []).some((s) => skillsEqual(s, skill))) {
      matchedRequired.push(skill);
    } else {
      missingRequired.push(skill);
    }
  }
  const reqScore =
    requiredSkills.length === 0
      ? weights.requiredSkills
      : (matchedRequired.length / requiredSkills.length) * weights.requiredSkills;
  const requiredComponent = component(
    reqScore,
    weights.requiredSkills,
    requiredSkills.length === 0
      ? "Job lists no required skills."
      : `${matchedRequired.length} of ${requiredSkills.length} required skills found in the resume.`,
  );

  // ── Preferred skills (20) ───────────────────────────────────────────
  const matchedPreferred: string[] = [];
  const unverifiedPreferred: string[] = [];
  for (const skill of preferredSkills) {
    if (skillInText(text, skill) || (parsed?.skills ?? []).some((s) => skillsEqual(s, skill))) {
      matchedPreferred.push(skill);
    } else {
      unverifiedPreferred.push(skill);
    }
  }
  const prefScore =
    preferredSkills.length === 0
      ? weights.preferredSkills
      : (matchedPreferred.length / preferredSkills.length) * weights.preferredSkills;
  const preferredComponent = component(
    prefScore,
    weights.preferredSkills,
    preferredSkills.length === 0
      ? "Job lists no preferred skills."
      : `${matchedPreferred.length} of ${preferredSkills.length} preferred skills found.`,
  );

  // ── Experience (15) ────────────────────────────────────────────────
  const years = parsed?.yearsOfExperience ?? null;
  const minYears = job.minExperienceYears ?? 0;
  let expScore: number;
  let expDetail: string;
  if (minYears <= 0) {
    expScore = weights.experience;
    expDetail = "Job has no minimum experience requirement.";
  } else if (years === null) {
    expScore = weights.experience * 0.5;
    expDetail = `Job requires ${minYears}+ years; resume does not state years of experience clearly (scored neutrally).`;
  } else {
    const ratio = clamp(years / minYears, 0, 1);
    expScore = ratio * weights.experience;
    expDetail = `Resume indicates ~${years} year(s) of experience; job requires ${minYears}+.`;
  }
  const experienceComponent = component(expScore, weights.experience, expDetail);

  // ── Role relevance (20): keyword overlap between job text and resume ─
  const jobText = [job.title, job.description, job.responsibilities, job.requirements]
    .filter(Boolean)
    .join(" ");
  const terms = significantTerms(jobText);
  const matchedTerms = terms.filter((t) => wordBoundaryRegex(t).test(text));
  const coverage = terms.length === 0 ? 1 : matchedTerms.length / terms.length;
  // 50% term coverage earns full marks; scaled linearly below that.
  const roleScore = clamp(coverage / 0.5, 0, 1) * weights.roleRelevance;
  const roleComponent = component(
    roleScore,
    weights.roleRelevance,
    `${matchedTerms.length} of ${terms.length} key terms from the job description appear in the resume.`,
  );

  // ── Project evidence (5) ────────────────────────────────────────────
  const projects = parsed?.projects ?? [];
  const allJobSkills = [...requiredSkills, ...preferredSkills];
  let projectScore: number;
  let projectDetail: string;
  if (projects.length === 0) {
    projectScore = weights.projects * 0.5;
    projectDetail = "No project section detected in the resume (scored neutrally).";
  } else {
    const relevant = projects.filter((p) => {
      const blob = `${p.name} ${p.description ?? ""} ${p.technologies.join(" ")}`;
      return allJobSkills.some((s) => skillInText(blob, s));
    });
    const ratio = clamp(relevant.length / Math.min(projects.length, 3), 0, 1);
    projectScore = ratio * weights.projects;
    projectDetail = `${relevant.length} of ${projects.length} parsed project(s) reference skills required by the job.`;
  }
  const projectsComponent = component(projectScore, weights.projects, projectDetail);

  const breakdown: ScoreBreakdown = {
    requiredSkills: requiredComponent,
    preferredSkills: preferredComponent,
    experience: experienceComponent,
    roleRelevance: roleComponent,
    projects: projectsComponent,
  };

  const overallScore = clamp(
    Object.values(breakdown).reduce((sum, c) => sum + c.score, 0),
    0,
    100,
  );

  // ── Evidence ────────────────────────────────────────────────────────
  const evidence: EvidenceItem[] = [];
  for (const skill of [...matchedRequired, ...matchedPreferred]) {
    const snippet = findEvidenceSnippet(text, skill);
    evidence.push({
      skill,
      snippet: snippet ?? "",
      status: isDemonstrated(snippet) ? "demonstrated" : snippet ? "mentioned" : "not_found",
    });
  }

  // ── Confidence ──────────────────────────────────────────────────────
  let confidence: ConfidenceLevel;
  const evidenceCount = evidence.filter((e) => e.snippet).length;
  if (text.length < 400 || evidenceCount === 0) confidence = "LOW";
  else if (text.length < 1200 || matchedRequired.length < Math.ceil(requiredSkills.length / 2)) confidence = "MEDIUM";
  else confidence = "HIGH";

  return {
    overallScore: Math.round(overallScore * 10) / 10,
    breakdown,
    matchedSkills: [...matchedRequired, ...matchedPreferred],
    missingSkills: missingRequired,
    unverifiedPreferredSkills: unverifiedPreferred,
    evidence,
    confidence,
    method: "rule-based",
    methodologyVersion: METHODOLOGY_VERSION,
  };
}
