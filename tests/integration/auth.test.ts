// Integration tests for the auth service: registration, login, sessions,
// password changes. Runs against the dedicated test database (prisma/test.db).
import { describe, it, expect, beforeEach } from "vitest";
import {
  registerCandidate,
  registerHR,
  login,
  changePassword,
  AuthServiceError,
} from "@/services/auth/service";
import { verifySession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { resetDb, TEST_PASSWORD } from "../helpers";

async function catchErr(p: Promise<unknown>): Promise<AuthServiceError> {
  const err = await p.catch((e: unknown) => e);
  expect(err).toBeInstanceOf(AuthServiceError);
  return err as AuthServiceError;
}

beforeEach(async () => {
  await resetDb();
});

describe("registerCandidate", () => {
  it("creates a CANDIDATE user with a profile and normalizes the email", async () => {
    const { userId } = await registerCandidate({
      name: "Alice",
      email: "  Alice@Example.COM ",
      password: TEST_PASSWORD,
    });
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { candidateProfile: true },
    });
    expect(user).not.toBeNull();
    expect(user!.email).toBe("alice@example.com");
    expect(user!.role).toBe("CANDIDATE");
    expect(user!.passwordHash).not.toBe(TEST_PASSWORD); // hashed
    expect(user!.candidateProfile).not.toBeNull();
  });

  it("rejects a duplicate email (case-insensitive) with EMAIL_TAKEN", async () => {
    await registerCandidate({ name: "A", email: "dup@example.com", password: TEST_PASSWORD });
    const err = await catchErr(
      registerCandidate({ name: "B", email: "DUP@example.com", password: TEST_PASSWORD }),
    );
    expect(err.code).toBe("EMAIL_TAKEN");
  });
});

describe("registerHR", () => {
  it("creates an HR user, company, and HR profile in one transaction", async () => {
    const { userId, companyId } = await registerHR({
      name: "Rita",
      email: "rita@acme.io",
      password: TEST_PASSWORD,
      companyName: "Acme",
      jobTitle: "Recruiter",
    });
    const hr = await prisma.hRProfile.findUnique({ where: { userId } });
    expect(hr).not.toBeNull();
    expect(hr!.companyId).toBe(companyId);
    expect(hr!.jobTitle).toBe("Recruiter");
    const user = await prisma.user.findUnique({ where: { id: userId } });
    expect(user!.role).toBe("HR");
  });

  it("rejects a duplicate company name with COMPANY_TAKEN", async () => {
    await registerHR({
      name: "R1",
      email: "r1@acme.io",
      password: TEST_PASSWORD,
      companyName: "Acme",
      jobTitle: "Recruiter",
    });
    const err = await catchErr(
      registerHR({
        name: "R2",
        email: "r2@acme.io",
        password: TEST_PASSWORD,
        companyName: "Acme", // different user, same company name (unique is case-sensitive)
        jobTitle: "Recruiter",
      }),
    );
    expect(err.code).toBe("COMPANY_TAKEN");
  });
});

describe("login", () => {
  it("rejects an unknown email and a wrong password with the same error", async () => {
    await registerCandidate({ name: "A", email: "a@example.com", password: TEST_PASSWORD });
    const e1 = await catchErr(login("nobody@example.com", TEST_PASSWORD, "CANDIDATE"));
    const e2 = await catchErr(login("a@example.com", "WrongPass1", "CANDIDATE"));
    expect(e1.code).toBe("INVALID_CREDENTIALS");
    expect(e2.code).toBe("INVALID_CREDENTIALS");
    expect(e1.message).toBe(e2.message); // no user enumeration
  });

  it("rejects role mismatch (candidate credentials on the HR login)", async () => {
    await registerCandidate({ name: "A", email: "a@example.com", password: TEST_PASSWORD });
    const err = await catchErr(login("a@example.com", TEST_PASSWORD, "HR"));
    expect(err.code).toBe("INVALID_CREDENTIALS");
  });

  it("returns a verifiable session token on success", async () => {
    const { userId } = await registerCandidate({ name: "A", email: "a@example.com", password: TEST_PASSWORD });
    const session = await login("a@example.com", TEST_PASSWORD, "CANDIDATE");
    expect(session.userId).toBe(userId);
    expect(session.role).toBe("CANDIDATE");
    const payload = await verifySession(session.token);
    expect(payload).not.toBeNull();
    expect(payload!.userId).toBe(userId);
    expect(payload!.email).toBe("a@example.com");
    expect(payload!.role).toBe("CANDIDATE");
  });

  it("rejects a tampered token", async () => {
    const { userId } = await registerCandidate({ name: "A", email: "a@example.com", password: TEST_PASSWORD });
    const session = await login("a@example.com", TEST_PASSWORD, "CANDIDATE");
    const tampered = session.token.slice(0, -4) + "AAAA";
    expect(await verifySession(tampered)).toBeNull();
    expect(await verifySession("not-a-jwt")).toBeNull();
    void userId;
  });
});

describe("changePassword", () => {
  it("rejects a wrong current password", async () => {
    const { userId } = await registerCandidate({ name: "A", email: "a@example.com", password: TEST_PASSWORD });
    const err = await catchErr(changePassword(userId, "WrongPass1", "NewPassword123"));
    expect(err.code).toBe("INVALID_CREDENTIALS");
  });

  it("changes the password so the new one works and the old one fails", async () => {
    const { userId } = await registerCandidate({ name: "A", email: "a@example.com", password: TEST_PASSWORD });
    await changePassword(userId, TEST_PASSWORD, "NewPassword123");
    const oldLogin = await catchErr(login("a@example.com", TEST_PASSWORD, "CANDIDATE"));
    expect(oldLogin.code).toBe("INVALID_CREDENTIALS");
    const newLogin = await login("a@example.com", "NewPassword123", "CANDIDATE");
    expect(newLogin.userId).toBe(userId);
  });
});
