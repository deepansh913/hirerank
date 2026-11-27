import { describe, it, expect } from "vitest";
import { weightsSchema, jobSchema, candidateRegisterSchema, changePasswordSchema, applicationStatusSchema } from "@/lib/validation/schemas";
import { STATUS_TRANSITIONS, APPLICATION_STATUSES } from "@/lib/types";

describe("zod schemas", () => {
  it("weightsSchema requires the sum to be exactly 100", () => {
    expect(weightsSchema.safeParse({ requiredSkills: 40, preferredSkills: 20, experience: 15, roleRelevance: 20, projects: 5 }).success).toBe(true);
    expect(weightsSchema.safeParse({ requiredSkills: 40, preferredSkills: 20, experience: 15, roleRelevance: 20, projects: 6 }).success).toBe(false);
  });

  it("jobSchema coerces numeric strings and validates enums", () => {
    const ok = jobSchema.safeParse({
      title: "Backend Engineer",
      description: "Build backend services and APIs for our platform.",
      requiredSkills: "TypeScript, Node.js",
      preferredSkills: "",
      employmentType: "FULL_TIME",
      workplaceType: "REMOTE",
      experienceLevel: "MID",
      minExperienceYears: "3",
      currency: "usd",
      salaryVisible: "true",
      openings: "2",
      deadline: "",
      status: "PUBLISHED",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.minExperienceYears).toBe(3);
      expect(ok.data.currency).toBe("USD");
      expect(ok.data.salaryVisible).toBe(true);
      expect(ok.data.requiredSkills).toEqual(["TypeScript", "Node.js"]);
    }
    expect(jobSchema.safeParse({ title: "x", description: "short", employmentType: "NOPE", workplaceType: "REMOTE", experienceLevel: "MID", minExperienceYears: 0, currency: "USD", salaryVisible: true, openings: 1, status: "DRAFT" }).success).toBe(false);
  });

  it("password policy requires length, upper, lower and digit", () => {
    const base = { name: "A B", email: "a@b.co", confirmPassword: "", terms: true };
    expect(candidateRegisterSchema.safeParse({ ...base, password: "Password1", confirmPassword: "Password1" }).success).toBe(true);
    expect(candidateRegisterSchema.safeParse({ ...base, password: "password1", confirmPassword: "password1" }).success).toBe(false);
    expect(candidateRegisterSchema.safeParse({ ...base, password: "PASSWORD1", confirmPassword: "PASSWORD1" }).success).toBe(false);
    expect(candidateRegisterSchema.safeParse({ ...base, password: "Pass1", confirmPassword: "Pass1" }).success).toBe(false);
    expect(candidateRegisterSchema.safeParse({ ...base, password: "Password1", confirmPassword: "Password2" }).success).toBe(false);
    expect(candidateRegisterSchema.safeParse({ ...base, password: "Password1", confirmPassword: "Password1", terms: false }).success).toBe(false);
  });

  it("changePasswordSchema enforces confirmation match", () => {
    expect(changePasswordSchema.safeParse({ currentPassword: "Old12345", newPassword: "New12345", confirmPassword: "New12345" }).success).toBe(true);
    expect(changePasswordSchema.safeParse({ currentPassword: "Old12345", newPassword: "New12345", confirmPassword: "Different1" }).success).toBe(false);
  });

  it("applicationStatusSchema only accepts known statuses", () => {
    expect(applicationStatusSchema.safeParse({ applicationId: "x", newStatus: "SHORTLISTED" }).success).toBe(true);
    expect(applicationStatusSchema.safeParse({ applicationId: "x", newStatus: "BOGUS" }).success).toBe(false);
  });
});

describe("status transition rules", () => {
  it("terminal states have no outgoing transitions", () => {
    expect(STATUS_TRANSITIONS.HIRED).toEqual([]);
    expect(STATUS_TRANSITIONS.REJECTED).toEqual([]);
    expect(STATUS_TRANSITIONS.WITHDRAWN).toEqual([]);
  });

  it("every listed transition target is a valid status", () => {
    for (const [from, targets] of Object.entries(STATUS_TRANSITIONS)) {
      expect(APPLICATION_STATUSES).toContain(from);
      for (const t of targets) expect(APPLICATION_STATUSES).toContain(t);
    }
  });

  it("candidates can withdraw from any non-terminal state", () => {
    for (const s of ["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW"] as const) {
      expect(STATUS_TRANSITIONS[s]).toContain("WITHDRAWN");
    }
  });
});
