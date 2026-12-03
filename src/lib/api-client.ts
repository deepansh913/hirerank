import { getCookieHeader } from "@/lib/auth/session";

/**
 * Server-side client for the Render API.
 *
 * Server Actions used to call `src/services/**` directly. After the split they
 * call this instead, which forwards the caller's session cookie to Render so
 * the API can authenticate the exact same user. Components are untouched — the
 * action signatures are identical.
 *
 * When `API_BASE_URL` is unset (local dev without the API server) calls fail
 * loudly rather than silently succeeding with stale data.
 */
const BASE = () => process.env.API_BASE_URL ?? "";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  const base = BASE();
  if (!base) {
    throw new ApiError(503, "API_BASE_URL is not configured. The API server is unreachable.");
  }
  const cookie = await getCookieHeader();
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(res.status, `Malformed response from API (${res.status}).`);
  }
  return parsed as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, "GET");
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, "POST", body);
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, "PATCH", body);
}

export function apiDelete<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, "DELETE", body);
}