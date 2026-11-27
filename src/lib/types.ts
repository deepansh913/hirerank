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
