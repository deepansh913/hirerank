import { Router } from "express";
import { prisma } from "@/lib/db/prisma";
import { requireUser } from "@/lib/auth/guards";
import { changePassword, AuthServiceError } from "@/services/auth/service";
import { changePasswordSchema } from "@/lib/validation/schemas";
import { deleteResumeFile } from "@/lib/storage/files";
import { audit } from "@/services/audit";
import { clearSessionCookie, errorBody, errorStatus, json } from "../lib/http";

export const accountRouter = Router();

accountRouter.post("/password", async (req, res) => {
  let userId: string;
  try {
    const session = await requireUser();
    userId = session.userId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    json(res, 400, { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." });
    return;
  }
  try {
    await changePassword(userId, parsed.data.currentPassword, parsed.data.newPassword);
    await audit({ actorId: userId, action: "password.changed", entityType: "User", entityId: userId });
    json(res, 200, { ok: true, message: "Password updated." });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      json(res, errorStatus(err), { ok: false, error: err.message });
      return;
    }
    console.error("[api] change password:", err);
    json(res, 500, { ok: false, error: "Could not change the password." });
  }
});

/**
 * DELETE /api/account — deletes the user, profile, resume files and related rows.
 * Application records are anonymised (kept for the company's history) while the
 * candidate profile and resume files are removed.
 */
accountRouter.delete("/", async (_req, res) => {
  let userId: string;
  try {
    const session = await requireUser();
    userId = session.userId;
  } catch (err) {
    json(res, errorStatus(err), errorBody(err, "Sign in required."));
    return;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { candidateProfile: { include: { resumes: true } } },
    });
    if (!user) {
      json(res, 404, { ok: false, error: "Account not found." });
      return;
    }
    for (const resume of user.candidateProfile?.resumes ?? []) {
      await deleteResumeFile(resume.storagePath);
    }
    await audit({ actorId: userId, action: "account.deleted", entityType: "User", entityId: userId });
    await prisma.user.delete({ where: { id: userId } });
    clearSessionCookie(res);
    json(res, 200, { ok: true, message: "Account deleted." });
  } catch (err) {
    console.error("[api] delete account:", err);
    json(res, 500, { ok: false, error: "Could not delete the account." });
  }
});