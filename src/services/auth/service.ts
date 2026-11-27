// Authentication service: registration, login. Used by the API route
// handlers and directly testable. Passwords are hashed with bcrypt; sessions
// are signed JWTs in HTTP-only cookies (see lib/auth/session.ts).

import { prisma } from "@/lib/db/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, type SessionPayload } from "@/lib/auth/session";
import type { Role } from "@/lib/types";

export class AuthServiceError extends Error {
  code: "EMAIL_TAKEN" | "INVALID_CREDENTIALS" | "COMPANY_TAKEN" | "VALIDATION";
  constructor(code: AuthServiceError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export async function registerCandidate(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ userId: string }> {
  const email = input.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AuthServiceError("EMAIL_TAKEN", "An account with this email already exists.");

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash,
      role: "CANDIDATE",
      candidateProfile: {
        create: { phone: input.phone?.trim() || null },
      },
    },
  });
  return { userId: user.id };
}

export async function registerHR(input: {
  name: string;
  email: string;
  password: string;
  companyName: string;
  jobTitle: string;
}): Promise<{ userId: string; companyId: string }> {
  const email = input.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AuthServiceError("EMAIL_TAKEN", "An account with this email already exists.");

  const companyName = input.companyName.trim();
  const existingCompany = await prisma.company.findUnique({ where: { name: companyName } });
  if (existingCompany) {
    throw new AuthServiceError(
      "COMPANY_TAKEN",
      "A company with this name already exists on HireRank. Please sign in with the existing HR account for this company.",
    );
  }

  const passwordHash = await hashPassword(input.password);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash,
        role: "HR",
      },
    });
    const company = await tx.company.create({
      data: { name: companyName, contactEmail: email },
    });
    await tx.hRProfile.create({
      data: { userId: user.id, companyId: company.id, jobTitle: input.jobTitle.trim() },
    });
    return { userId: user.id, companyId: company.id };
  });
  return result;
}

export async function login(email: string, password: string, expectedRole: Role): Promise<SessionPayload & { token: string }> {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  // Same error for unknown email and wrong password (no user enumeration).
  if (!user) throw new AuthServiceError("INVALID_CREDENTIALS", "Invalid email or password.");
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw new AuthServiceError("INVALID_CREDENTIALS", "Invalid email or password.");
  if (user.role !== expectedRole) {
    throw new AuthServiceError(
      "INVALID_CREDENTIALS",
      expectedRole === "CANDIDATE"
        ? "This account is a recruiter account. Please use the HR sign-in."
        : "This account is a candidate account. Please use the candidate sign-in.",
    );
  }
  const payload: SessionPayload = { userId: user.id, email: user.email, role: user.role as Role, name: user.name };
  const token = await createSession(payload);
  return { ...payload, token };
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AuthServiceError("INVALID_CREDENTIALS", "Account not found.");
  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) throw new AuthServiceError("INVALID_CREDENTIALS", "Current password is incorrect.");
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(newPassword) },
  });
}
