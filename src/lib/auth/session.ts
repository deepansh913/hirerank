import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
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

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: env.sessionMaxAge(),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Read and verify the session from the request cookies. Returns null when absent/invalid. */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}
