import { z } from "zod";
import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  ROLES,
  WORKPLACE_TYPES,
} from "@/lib/types";

// ── Helpers ────────────────────────────────────────────────────────────

const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter a valid email address.")
  .max(254)
  .email("Enter a valid email address.")
  .toLowerCase();

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.")
  .regex(/[a-z]/, "Password must contain a lowercase letter.")
  .regex(/[A-Z]/, "Password must contain an uppercase letter.")
  .regex(/[0-9]/, "Password must contain a number.");

const urlSchema = z
  .string()
  .trim()
  .max(500)
  .url("Enter a valid URL (including https://).")
  .optional()
  .or(z.literal(""));

const termsSchema = z
  .literal(true, { errorMap: () => ({ message: "You must accept the terms and privacy policy." }) });

export const skillListSchema = z
  .string()
  .max(2000)
  .transform((s) =>
    s
      .split(",")
      .map((x) => x.trim().replace(/\s+/g, " "))
      .filter((x) => x.length > 0 && x.length <= 60)
      .slice(0, 50),
  );

// ── Auth ───────────────────────────────────────────────────────────────

export const candidateRegisterSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name.").max(100),
    email: emailSchema,
    phone: z.string().trim().max(30).optional().or(z.literal("")),
    password: passwordSchema,
    confirmPassword: z.string(),
    terms: termsSchema,
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const hrRegisterSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name.").max(100),
    email: emailSchema,
    companyName: z.string().trim().min(2, "Enter your company name.").max(120),
    jobTitle: z.string().trim().min(2, "Enter your job title.").max(100),
    password: passwordSchema,
    confirmPassword: z.string(),
    terms: termsSchema,
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

// ── Candidate profile ──────────────────────────────────────────────────

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  headline: z.string().trim().max(160).optional().or(z.literal("")),
  summary: z.string().trim().max(3000).optional().or(z.literal("")),
  linkedinUrl: urlSchema,
  githubUrl: urlSchema,
  portfolioUrl: urlSchema,
  skills: skillListSchema,
  preferredJobTitles: skillListSchema,
  preferredLocations: skillListSchema,
  preferredEmploymentTypes: skillListSchema,
  expectedSalaryMin: z.coerce.number().int().min(0).max(100_000_000).optional().nullable(),
  expectedSalaryMax: z.coerce.number().int().min(0).max(100_000_000).optional().nullable(),
  experience: z.string().max(20000), // JSON string of ProfileExperience[]
  education: z.string().max(20000),
  projects: z.string().max(20000),
  certifications: z.string().max(20000),
  languages: z.string().max(20000),
  achievements: z.string().max(20000),
});

// ── Resume corrections ─────────────────────────────────────────────────

export const parsedResumeCorrectionSchema = z.object({
  name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().max(254).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  summary: z.string().trim().max(3000).optional().or(z.literal("")),
  skills: skillListSchema,
  yearsOfExperience: z.coerce.number().min(0).max(60).optional().nullable(),
  certifications: skillListSchema,
  languages: skillListSchema,
});

// ── Jobs ───────────────────────────────────────────────────────────────

export const jobSchema = z.object({
  title: z.string().trim().min(3, "Job title is required.").max(150),
  department: z.string().trim().max(100).optional().or(z.literal("")),
  description: z.string().trim().min(20, "Add a job description (min 20 characters).").max(20000),
  responsibilities: z.string().trim().max(10000).optional().or(z.literal("")),
  requirements: z.string().trim().max(10000).optional().or(z.literal("")),
  benefits: z.string().trim().max(10000).optional().or(z.literal("")),
  aboutCompany: z.string().trim().max(5000).optional().or(z.literal("")),
  requiredSkills: skillListSchema,
  preferredSkills: skillListSchema,
  employmentType: z.enum(EMPLOYMENT_TYPES),
  workplaceType: z.enum(WORKPLACE_TYPES),
  experienceLevel: z.enum(EXPERIENCE_LEVELS),
  minExperienceYears: z.coerce.number().int().min(0).max(40),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  salaryMin: z.coerce.number().int().min(0).max(100_000_000).optional().nullable(),
  salaryMax: z.coerce.number().int().min(0).max(100_000_000).optional().nullable(),
  currency: z.string().trim().length(3, "Use a 3-letter currency code, e.g. USD.").toUpperCase(),
  salaryVisible: z.coerce.boolean(),
  openings: z.coerce.number().int().min(1).max(1000),
  deadline: z.string().optional().or(z.literal("")),
  status: z.enum(JOB_STATUSES),
});

export const companySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  website: urlSchema,
  industry: z.string().trim().max(100).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  size: z.string().trim().max(60).optional().or(z.literal("")),
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid email.")
    .optional()
    .or(z.literal("")),
});

// ── Applications ───────────────────────────────────────────────────────

export const applySchema = z.object({
  jobId: z.string().min(1),
  resumeId: z.string().min(1),
  coverLetter: z.string().trim().max(5000).optional().or(z.literal("")),
});

export const applicationStatusSchema = z.object({
  applicationId: z.string().min(1),
  newStatus: z.enum(APPLICATION_STATUSES),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const noteSchema = z.object({
  applicationId: z.string().min(1),
  content: z.string().trim().min(1, "Note cannot be empty.").max(5000),
  noteId: z.string().optional(),
});

export const interviewSchema = z.object({
  applicationId: z.string().min(1),
  scheduledAt: z.string().min(1, "Pick a date and time."),
  locationOrLink: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const interviewFeedbackSchema = z.object({
  interviewId: z.string().min(1),
  feedback: z.string().trim().max(5000).optional().or(z.literal("")),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]),
});

// ── Ranking weights ────────────────────────────────────────────────────

export const weightsSchema = z
  .object({
    requiredSkills: z.coerce.number().min(0).max(100),
    preferredSkills: z.coerce.number().min(0).max(100),
    experience: z.coerce.number().min(0).max(100),
    roleRelevance: z.coerce.number().min(0).max(100),
    projects: z.coerce.number().min(0).max(100),
  })
  .refine((w) => {
    const total = w.requiredSkills + w.preferredSkills + w.experience + w.roleRelevance + w.projects;
    return Math.abs(total - 100) < 0.001;
  }, "Weights must add up to exactly 100.");

// ── Misc ───────────────────────────────────────────────────────────────

export const roleSchema = z.enum(ROLES);

export type CandidateRegisterInput = z.infer<typeof candidateRegisterSchema>;
export type HrRegisterInput = z.infer<typeof hrRegisterSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type JobInput = z.infer<typeof jobSchema>;
export type CompanyInput = z.infer<typeof companySchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
