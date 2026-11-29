// Shared domain types. These mirror the String-based status fields in the
// Prisma schema (SQLite has no native enums) and are validated with Zod.

export const ROLES = ["CANDIDATE", "HR"] as const;
export type Role = (typeof ROLES)[number];

export const APPLICATION_STATUSES = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// Allowed transitions in the recruitment pipeline.
export const STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "REJECTED", "WITHDRAWN"],
  UNDER_REVIEW: ["SHORTLISTED", "INTERVIEW", "REJECTED", "WITHDRAWN"],
  SHORTLISTED: ["INTERVIEW", "REJECTED", "HIRED", "WITHDRAWN"],
  INTERVIEW: ["HIRED", "REJECTED", "WITHDRAWN"],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

export const JOB_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "TEMPORARY",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const WORKPLACE_TYPES = ["REMOTE", "HYBRID", "ONSITE"] as const;
export type WorkplaceType = (typeof WORKPLACE_TYPES)[number];

export const EXPERIENCE_LEVELS = ["ENTRY", "MID", "SENIOR", "LEAD", "PRINCIPAL"] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const PARSING_STATUSES = ["PENDING", "COMPLETED", "FAILED"] as const;
export type ParsingStatus = (typeof PARSING_STATUSES)[number];

export const CONFIDENCE_LEVELS = ["HIGH", "MEDIUM", "LOW"] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export const INTERVIEW_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED"] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

// ── Structured resume data ────────────────────────────────────────────

// NOTE: these are `type` aliases (not interfaces) on purpose — object-literal
// type aliases get implicit index signatures in TypeScript, which makes them
// assignable to Prisma's InputJsonValue when stored in Json columns.

export type ParsedResume = {
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  summary: string | null;
  skills: string[];
  yearsOfExperience: number | null;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  projects: ProjectEntry[];
  certifications: string[];
  languages: string[];
  // Fields the parser could not determine are explicitly marked unknown.
  unknownFields: string[];
};

export type ExperienceEntry = {
  title: string;
  company: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
};

export type EducationEntry = {
  degree: string;
  institution: string;
  startDate: string | null;
  endDate: string | null;
};

export type ProjectEntry = {
  name: string;
  description: string | null;
  technologies: string[];
};

// ── Ranking engine types ──────────────────────────────────────────────

export const SCORE_CRITERIA = [
  "requiredSkills",
  "preferredSkills",
  "experience",
  "roleRelevance",
  "projects",
] as const;
export type ScoreCriterion = (typeof SCORE_CRITERIA)[number];

export type ScoreComponent = {
  score: number; // 0..max
  max: number;
  detail: string;
};

export type ScoreBreakdown = {
  requiredSkills: ScoreComponent;
  preferredSkills: ScoreComponent;
  experience: ScoreComponent;
  roleRelevance: ScoreComponent;
  projects: ScoreComponent;
};

export type EvidenceItem = {
  skill: string;
  snippet: string; // verbatim (trimmed) excerpt from the resume text
  status: "demonstrated" | "mentioned" | "not_found";
};

export type RankingResult = {
  overallScore: number; // 0..100
  breakdown: ScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[]; // required skills not found in the resume
  unverifiedPreferredSkills: string[];
  evidence: EvidenceItem[];
  confidence: ConfidenceLevel;
  method: "rule-based" | "ollama";
  methodologyVersion: string;
};

export type ScoringWeights = {
  requiredSkills: number;
  preferredSkills: number;
  experience: number;
  roleRelevance: number;
  projects: number;
};

export const DEFAULT_WEIGHTS: ScoringWeights = {
  requiredSkills: 40,
  preferredSkills: 20,
  experience: 15,
  roleRelevance: 20,
  projects: 5,
};

export const METHODOLOGY_VERSION = "rule-based-v1";

// ── Profile JSON entry types ──────────────────────────────────────────

export type ProfileExperience = {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string; // "" = Present
  description: string;
};

export type ProfileEducation = {
  id: string;
  degree: string;
  institution: string;
  startDate: string;
  endDate: string;
};

export type ProfileProject = {
  id: string;
  name: string;
  description: string;
  technologies: string; // comma separated in the form
  url: string;
};

export type ProfileCertification = {
  id: string;
  name: string;
  issuer: string;
  year: string;
};

export type ProfileLanguage = {
  id: string;
  language: string;
  proficiency: string;
};

// ── Career roadmap types ──────────────────────────────────────────────

export const ROADMAP_SOURCES = ["MANUAL", "JOB"] as const;
export type RoadmapSource = (typeof ROADMAP_SOURCES)[number];

export const ROADMAP_STATUSES = ["ACTIVE", "COMPLETED", "ARCHIVED"] as const;
export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number];

export const TASK_KINDS = ["LEARN", "PRACTICE", "PROJECT", "ASSESSMENT", "READ"] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "DONE", "SKIPPED"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const SKILL_GAP_STATUSES = [
  "DEMONSTRATED",
  "PARTIAL",
  "NEEDS_IMPROVEMENT",
  "NOT_EVIDENCED",
  "OPTIONAL",
] as const;
export type SkillGapStatus = (typeof SKILL_GAP_STATUSES)[number];

export type SkillGapItem = {
  skill: string; // canonical skill name
  required: boolean; // true = job-required, false = preferred (optional)
  status: SkillGapStatus;
  evidence: string | null; // verbatim resume snippet when available
  related: string[]; // candidate skills in the same family (for PARTIAL)
};

export const RESOURCE_KINDS = ["DOCS", "GUIDE", "COURSE", "BOOK", "TOOL", "REPO", "PAID"] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export type CatalogResource = {
  key: string;
  title: string;
  url: string;
  provider: string;
  kind: ResourceKind;
  verified: true;
  verifiedAt: string; // date the URL was actually fetched and returned content
};

export type GeneratedTask = {
  key: string;
  title: string;
  description: string;
  kind: TaskKind;
  estimatedHours: number;
  resourceKeys: string[];
};

export type GeneratedPhase = {
  key: string;
  title: string;
  description: string;
  targetWeeks: number;
  tasks: GeneratedTask[];
};

export type GeneratedRoadmap = {
  title: string;
  targetRole: string;
  summary: string;
  phases: GeneratedPhase[];
};

export type RoleFamily = "backend" | "frontend" | "devops" | "data" | "mobile" | "generic";

// ── Career Copilot (assistant) types ──────────────────────────────────

export const CHAT_MODES = ["MENTOR", "RESUME", "INTERVIEW", "TUTOR", "JOB_MATCH", "ROADMAP"] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

export const CHAT_ROLES = ["USER", "ASSISTANT", "SYSTEM"] as const;
export type ChatRole = (typeof CHAT_ROLES)[number];

export type ChatMessageInput = {
  role: "user" | "assistant" | "system";
  content: string;
};

export type AssistantStatus = {
  available: boolean;
  configured: boolean; // is a provider configured at all?
  reason: "ok" | "not-configured" | "unreachable" | "model-unavailable" | "quota" | "overloaded" | null; // why unavailable
  provider: "GEMINI" | "OLLAMA" | null;
  model: string | null;
  baseUrlHost: string | null; // host only — never leak credentials
  checkedAt: string;
};

// ── Resume Maker types ──────────────────────────────────────────────────

export const RESUME_TEMPLATES = ["CLASSIC", "MODERN", "COMPACT"] as const;
export type ResumeTemplate = (typeof RESUME_TEMPLATES)[number];

export type ResumeLink = { label: string; url: string };
export type ResumeExperience = {
  role: string;
  company: string;
  location: string;
  start: string;
  end: string; // "" = Present
  bullets: string[];
};
export type ResumeEducation = {
  degree: string;
  institution: string;
  start: string;
  end: string;
  detail: string;
};
export type ResumeProject = { name: string; description: string; tech: string; url: string };
export type ResumeCertification = { name: string; issuer: string; year: string };

export type ResumeContent = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  links: ResumeLink[];
  summary: string;
  experience: ResumeExperience[];
  education: ResumeEducation[];
  skills: string[];
  projects: ResumeProject[];
  certifications: ResumeCertification[];
};
