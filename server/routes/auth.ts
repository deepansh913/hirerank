import { Router } from "express";
import type { Request } from "express";
import {
  candidateRegisterSchema,
  hrRegisterSchema,
  loginSchema,
} from "@/lib/validation/schemas";
import {
  AuthServiceError,
  login,
  registerCandidate,
  registerHR,
} from "@/services/auth/service";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { clientIp, json, setSessionCookie, clearSessionCookie } from "../lib/http";

/**
 * Auth endpoints. These are the only routes that WRITE the session cookie, so
 * they are the reason the split works at all: Render issues the cookie, the
 * browser stores it for the Vercel origin, and Vercel forwards it back on every
 * server-side call.
 */
export const authRouter = Router();

function limited(req: Request, scope: string, limit = 10): boolean {
  return checkRateLimit(`${scope}:${clientIp(req)}`, { limit, windowMs: 60_000 });
}

function fieldErrors(err: unknown): Record<string, string> | undefined {
  if (err && typeof err === "object" && "flatten" in err) {
    const flat = (err as { flatten: () => { fieldErrors: Record<string, string[]> } }).flatten();
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(flat.fieldErrors)) if (v?.[0]) out[k] = v[0];
    return out;
  }
  return undefined;
}

authRouter.post("/candidate/login", async (req, res) => {
  if (!limited(req, "login")) {
    json(res, 429, { ok: false, error: "Too many attempts. Please wait a minute and try again." });
    return;
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Enter a valid email and password." });
    return;
  }
  try {
    const session = await login(parsed.data.email, parsed.data.password, "CANDIDATE");
    setSessionCookie(res, session.token);
    json(res, 200, { ok: true, redirectTo: "/candidate/dashboard" });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      json(res, 401, { ok: false, error: err.message });
      return;
    }
    console.error("[api] candidate login:", err);
    json(res, 500, { ok: false, error: "Sign-in failed. Please try again." });
  }
});

authRouter.post("/hr/login", async (req, res) => {
  if (!limited(req, "login")) {
    json(res, 429, { ok: false, error: "Too many attempts. Please wait a minute and try again." });
    return;
  }
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: "Enter a valid email and password." });
    return;
  }
  try {
    const session = await login(parsed.data.email, parsed.data.password, "HR");
    setSessionCookie(res, session.token);
    json(res, 200, { ok: true, redirectTo: "/hr/dashboard" });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      json(res, 401, { ok: false, error: err.message });
      return;
    }
    console.error("[api] hr login:", err);
    json(res, 500, { ok: false, error: "Sign-in failed. Please try again." });
  }
});

authRouter.post("/candidate/register", async (req, res) => {
  if (!limited(req, "register")) {
    json(res, 429, { ok: false, error: "Too many attempts. Please wait a minute and try again." });
    return;
  }
  const parsed = candidateRegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    });
    return;
  }
  try {
    const { userId } = await registerCandidate({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      phone: parsed.data.phone,
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const token = await createSession({
      userId: user.id,
      email: user.email,
      role: "CANDIDATE",
      name: user.name,
    });
    setSessionCookie(res, token);
    json(res, 200, { ok: true, redirectTo: "/candidate/dashboard" });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      json(res, 409, { ok: false, error: err.message });
      return;
    }
    console.error("[api] candidate register:", err);
    json(res, 500, { ok: false, error: "Registration failed. Please try again." });
  }
});

authRouter.post("/hr/register", async (req, res) => {
  if (!limited(req, "register")) {
    json(res, 429, { ok: false, error: "Too many attempts. Please wait a minute and try again." });
    return;
  }
  const parsed = hrRegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: fieldErrors(parsed.error),
    });
    return;
  }
  try {
    const { userId } = await registerHR({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      companyName: parsed.data.companyName,
      jobTitle: parsed.data.jobTitle,
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const token = await createSession({
      userId: user.id,
      email: user.email,
      role: "HR",
      name: user.name,
    });
    setSessionCookie(res, token);
    json(res, 200, { ok: true, redirectTo: "/hr/dashboard" });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      json(res, 409, { ok: false, error: err.message });
      return;
    }
    console.error("[api] hr register:", err);
    json(res, 500, { ok: false, error: "Registration failed. Please try again." });
  }
});

authRouter.post("/logout", (req, res) => {
  clearSessionCookie(res);
  json(res, 200, { ok: true, redirectTo: "/" });
});