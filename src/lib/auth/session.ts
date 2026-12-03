import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { getRequestStore } from "@/lib/request-context";
import type { Role } from "@/lib/types";

export const SESSION_COOKIE = "hirerank_session";

export interface SessionPayload {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

function getKey(): Uint8Array {
  return new TextEncoder().encode(env.sessionSecret());
}

export async function createSession(payload: SessionPayload): Promise<string> {
  const maxAge = env.sessionMaxAge();
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(getKey());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getKey(), { algorithms: ["HS256"] });
    const userId = payload.userId;
    const email = payload.email;
    const role = payload.role;
    const name = payload.name;
    if (
      typeof userId !== "string" ||
      typeof email !== "string" ||
      typeof name !== "string" ||
      (role !== "CANDIDATE" && role !== "HR")
    ) {
      return null;
    }
    return { userId, email, role, name };
  } catch {
    return null;
  }
}

/**
 * `next/headers` is imported lazily so this module can be loaded by the Express
 * API server (Render), where no Next.js request scope exists. Importing it at
 * the top level would pull Next's runtime into a plain Node process.
 */
async function nextCookies(): Promise<{ get: (n: string) => { value: string } | undefined; toString: () => string }> {
  const mod = await import("next/headers");
  return mod.cookies() as unknown as {
    get: (n: string) => { value: string } | undefined;
    toString: () => string;
  };
}

/**
 * Read and verify the session. Prefers the Express request store; falls back to
 * the Next.js cookie scope. Returns null when absent/invalid.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const store = getRequestStore();
  if (store) return store.session;
  const jar = await nextCookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

/** Raw cookie header for the current Next.js request (used to forward to Render). */
export async function getCookieHeader(): Promise<string | null> {
  const store = getRequestStore();
  if (store) return null; // already server-side; nothing to forward
  const jar = await nextCookies();
  return jar.toString();
}

// ── Next.js-only cookie writers ─────────────────────────────────────────
// The Express server sets cookies directly on its own response; these two are
// used by the Next.js route handlers that still run on Vercel.

export async function setSessionCookie(token: string): Promise<void> {
  const store = await nextCookies();
  (store as unknown as {
    set: (name: string, value: string, opts: Record<string, unknown>) => void;
  }).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: env.sessionMaxAge(),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await nextCookies();
  (store as unknown as { delete: (name: string) => void }).delete(SESSION_COOKIE);
}