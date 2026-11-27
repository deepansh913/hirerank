import type { Job } from "@prisma/client";
import type { JobFormValues } from "@/components/hr/job-form";

function joinSkills(v: unknown): string {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").join(", ") : "";
}

function toDateInput(d: Date | null): string {
  if (!d) return "";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/** Map a Job row to the string-based initial values used by the job form. */
export function jobToFormValues(job: Job): JobFormValues {
  return {
    title: job.title,
    department: job.department ?? "",
    description: job.description,
    responsibilities: job.responsibilities ?? "",
    requirements: job.requirements ?? "",
    benefits: job.benefits ?? "",
    aboutCompany: job.aboutCompany ?? "",
    requiredSkills: joinSkills(job.requiredSkills),
    preferredSkills: joinSkills(job.preferredSkills),
    employmentType: job.employmentType,
    workplaceType: job.workplaceType,
    experienceLevel: job.experienceLevel,
    minExperienceYears: String(job.minExperienceYears),
    location: job.location ?? "",
    salaryMin: job.salaryMin?.toString() ?? "",
    salaryMax: job.salaryMax?.toString() ?? "",
    currency: job.currency,
    salaryVisible: job.salaryVisible,
    openings: String(job.openings),
    deadline: toDateInput(job.deadline),
    status: job.status,
  };
}

export function emptyJobFormValues(): JobFormValues {
  return {
    title: "",
    department: "",
    description: "",
    responsibilities: "",
    requirements: "",
    benefits: "",
    aboutCompany: "",
    requiredSkills: "",
    preferredSkills: "",
    employmentType: "FULL_TIME",
    workplaceType: "REMOTE",
    experienceLevel: "MID",
    minExperienceYears: "0",
    location: "",
    salaryMin: "",
    salaryMax: "",
    currency: "USD",
    salaryVisible: true,
    openings: "1",
    deadline: "",
    status: "DRAFT",
  };
}
