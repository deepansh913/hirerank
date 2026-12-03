import type { RequestHandler } from "express";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";
import { getRequestStore, runWithRequestAsync } from "@/lib/request-context";
import { readCookie } from "../lib/http";

/**
 * Resolves the session for every request and publishes it through the request
 * store, so `getSession()` / `requireUser()` work unchanged inside the shared
 * service layer. This is the Express equivalent of Next's `cookies()` scope.
 */
export const sessionMiddleware: RequestHandler = (req, _res, next) => {
  runWithRequestAsync(async () => {
    const token = readCookie(req, SESSION_COOKIE);
    const store = getRequestStore();
    if (store) store.session = token ? await verifySession(token) : null;
    next();
  }).catch(next);
};

/** Convenience for tests / scripts that need a request scope outside Express. */
export async function withSession<T>(
  token: string | undefined,
  fn: () => Promise<T>,
): Promise<T> {
  return runWithRequestAsync(async () => {
    const store = getRequestStore();
    if (store) store.session = token ? await verifySession(token) : null;
    return fn();
  });
}