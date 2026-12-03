"use server";

import { revalidatePath } from "next/cache";
import { apiDelete, apiPost } from "@/lib/api-client";
import { clearSessionCookie } from "@/lib/auth/session";
import type { ActionResult } from "@/actions/candidate";

/**
 * Account mutations. These used to call `src/services/auth/**` and Prisma
 * directly; they now call the Render API, which runs the same service code. The
 * exported signatures are unchanged, so every component that imports them keeps
 * working.
 *
 * `revalidatePath` still runs here so the Next.js page cache refreshes after a
 * successful mutation — that part of the render pipeline stays on Vercel.
 */

export async function changePasswordAction(formData: FormData): Promise<ActionResult> {
  const result = await apiPost<ActionResult>("/api/account/password", Object.fromEntries(formData.entries()));
  return result;
}

/**
 * Delete the signed-in account, its profile, resume files and related rows.
 * Application records are anonymised (kept for the company's history) while
 * the candidate profile and resume files are removed.
 *
 * The session cookie lives on the Vercel domain, so Render cannot clear it —
 * this action clears it here as well once the API reports success.
 */
export async function deleteAccountAction(): Promise<ActionResult> {
  const result = await apiDelete<ActionResult>("/api/account");
  if (result.ok) {
    await clearSessionCookie();
    revalidatePath("/");
  }
  return result;
}
