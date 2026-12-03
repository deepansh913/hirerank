import { AsyncLocalStorage } from "node:async_hooks";
import type { SessionPayload } from "@/lib/auth/session";

/**
 * Per-request context that works in BOTH runtimes.
 *
 * Next.js supplies the session through `next/headers` `cookies()`. The Express
 * API server on Render has no such scope, so its auth middleware stores the
 * verified session here instead. `getSession()` checks this store first and only
 * falls back to `next/headers` when it is absent — which is why the same
 * `src/services/**` code runs unchanged on Vercel and on Render.
 *
 * The store is also used to memoise the resolved user for the lifetime of one
 * request, replacing React's `cache()` (which only works inside a React render).
 */
export interface RequestStore {
  session: SessionPayload | null;
  user?: SessionPayload;
}

const storage = new AsyncLocalStorage<RequestStore>();

export function getRequestStore(): RequestStore | undefined {
  return storage.getStore();
}

/** Runs `fn` with a fresh request store (used by the Express auth middleware). */
export function runWithRequest<T>(fn: () => T): T {
  return storage.run({ session: null }, fn);
}

/** Async variant — `storage.run` cannot await the callback for us. */
export function runWithRequestAsync<T>(fn: () => Promise<T>): Promise<T> {
  return storage.run({ session: null }, fn);
}