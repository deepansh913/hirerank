import { prisma } from "@/lib/db/prisma";
import { getSession, type SessionPayload } from "@/lib/auth/session";
import { getRequestStore } from "@/lib/request-context";
import type { Role } from "@/lib/types";

export class AuthError extends Error {
  code: "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND";
  constructor(code: AuthError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

// Request-scoped memo: the layout and the page both call requireUser for the
// same request — without this the user row is fetched twice per page load.
// Memoised through the request store rather than React's `cache()` so the same
// guards work inside the Express API server, where no React render scope exists.
const requireUserCached = async (expectedRole?: Role): Promise<SessionPayload> => {
  const store = getRequestStore();
  if (store?.user) return store.user;

  const session = await getSession();
  if (!session) throw new AuthError("UNAUTHENTICATED", "You must be signed in.");
  if (expectedRole && session.role !== expectedRole) {
    throw new AuthError("FORBIDDEN", "You do not have access to this area.");
  }
  // Confirm the user still exists and the role has not changed server-side.
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });
  if (!user) throw new AuthError("UNAUTHENTICATED", "Account no longer exists.");
  if (user.role !== session.role) throw new AuthError("FORBIDDEN", "Role changed. Please sign in again.");
  if (store) store.user = session;
  return session;
};

export function requireUser(expectedRole?: Role): Promise<SessionPayload> {
  return requireUserCached(expectedRole);
}

export async function requireCandidate() {
  return requireUser("CANDIDATE");
}

export async function requireHR() {
  return requireUser("HR");
}

/** Returns the HR user's company id — all HR data access is scoped through this. */
export async function requireHRCompany(): Promise<{ session: SessionPayload; companyId: string }> {
  const session = await requireHR();
  const hrProfile = await prisma.hRProfile.findUnique({
    where: { userId: session.userId },
    select: { companyId: true },
  });
  if (!hrProfile) throw new AuthError("FORBIDDEN", "No company profile linked to this account.");
  return { session, companyId: hrProfile.companyId };
}

/** Returns the candidate profile id for the signed-in candidate. */
export async function requireCandidateProfile() {
  const session = await requireCandidate();
  const profile = await prisma.candidateProfile.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });
  if (!profile) throw new AuthError("FORBIDDEN", "Candidate profile not found.");
  return { session, candidateId: profile.id };
}
