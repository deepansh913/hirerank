import type { Request, Response } from "express";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { env } from "@/lib/env";

/** Send a JSON response. */
export function json(res: Response, status: number, body: unknown): void {
  res.status(status).json(body);
}

/** Read one cookie from the request. */
export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

/**
 * Set the session cookie directly on the Express response.
 * Mirrors `setSessionCookie` in `src/lib/auth/session.ts` (Next.js side) so the
 * two runtimes issue byte-identical cookies.
 */
export function setSessionCookie(res: Response, token: string): void {
  const secure = process.env.NODE_ENV === "production";
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${env.sessionMaxAge()}`,
  ];
  if (secure) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(res: Response): void {
  const secure = process.env.NODE_ENV === "production";
  const parts = [`${SESSION_COOKIE}=`, "HttpOnly", "Path=/", "SameSite=Lax", "Max-Age=0"];
  if (secure) parts.push("Secure");
  res.setHeader("Set-Cookie", parts.join("; "));
}

/** Best-effort client identifier for rate limiting. */
export function clientIp(req: Request): string {
  return (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim()
    ?? req.socket.remoteAddress
    ?? "unknown";
}

/** Map an AuthError-shaped failure to an HTTP status code. */
export function authStatus(err: unknown): number | null {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "UNAUTHENTICATED") return 401;
    if (code === "NOT_FOUND") return 404;
    if (code === "FORBIDDEN") return 403;
  }
  return null;
}

/**
 * Status code for any domain error carrying a `code` (AuthError,
 * RoadmapServiceError, ApplicationError, AtsServiceError, …). Falls back to 400
 * so validation-style failures surface as client errors, never silent 200s.
 */
export function errorStatus(err: unknown): number {
  const auth = authStatus(err);
  if (auth) return auth;
  if (err && typeof err === "object" && "code" in err) {
    if ((err as { code?: string }).code === "RATE_LIMITED") return 429;
  }
  return 400;
}

/** `{ ok:false, error, code }` body preserving the domain error's code. */
export function errorBody(err: unknown, fallback: string): { ok: false; error: string; code?: string } {
  if (err instanceof Error) {
    const code = (err as unknown as { code?: string }).code;
    return code ? { ok: false, error: err.message, code } : { ok: false, error: err.message };
  }
  return { ok: false, error: fallback };
}