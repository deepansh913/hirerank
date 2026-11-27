"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireUser, AuthError } from "@/lib/auth/guards";
import { clearSessionCookie } from "@/lib/auth/session";
import { changePassword, AuthServiceError } from "@/services/auth/service";
import { changePasswordSchema } from "@/lib/validation/schemas";
import { deleteResumeFile } from "@/lib/storage/files";
import { audit } from "@/services/audit";
import type { ActionResult } from "@/actions/candidate";

export async function changePasswordAction(formData: FormData): Promise<ActionResult> {
  try {
    const session = await requireUser();
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      return { ok: false, error: first?.message ?? "Invalid input." };
    }
    await changePassword(session.userId, parsed.data.currentPassword, parsed.data.newPassword);
    await audit({ actorId: session.userId, action: "password.changed", entityType: "User", entityId: session.userId });
    return { ok: true, message: "Password updated." };
  } catch (err) {
    if (err instanceof AuthServiceError) return { ok: false, error: err.message };
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] changePasswordAction:", err);
    return { ok: false, error: "Could not change the password." };
  }
}

/**
 * Delete the signed-in account, its profile, resume files and related rows.
 * Application records are anonymised (kept for the company's history) while
 * the candidate profile and resume files are removed.
 */
export async function deleteAccountAction(): Promise<ActionResult> {
  try {
    const session = await requireUser();
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { candidateProfile: { include: { resumes: true } } },
    });
    if (!user) return { ok: false, error: "Account not found." };

    // Remove resume files from disk.
    for (const resume of user.candidateProfile?.resumes ?? []) {
      await deleteResumeFile(resume.storagePath);
    }
    await audit({ actorId: session.userId, action: "account.deleted", entityType: "User", entityId: session.userId });
    await prisma.user.delete({ where: { id: session.userId } }); // cascades profile/resumes/notifications
    await clearSessionCookie();
    revalidatePath("/");
    return { ok: true, message: "Account deleted." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error("[actions] deleteAccountAction:", err);
    return { ok: false, error: "Could not delete the account." };
  }
}
