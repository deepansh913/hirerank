import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { audit } from "@/services/audit";

// Candidate data export (JSON) — their own profile, resumes metadata,
// applications, saved jobs and notifications. Resume file contents are not
// included; they can be downloaded individually.
export async function GET() {
  try {
    const { session, candidateId } = await requireCandidateProfile();
    const profile = await prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      include: {
        resumes: { select: { id: true, originalFilename: true, fileType: true, fileSize: true, parsingStatus: true, isDefault: true, createdAt: true } },
        applications: {
          include: {
            job: { select: { id: true, title: true, company: { select: { name: true } } } },
            score: true,
            statusHistory: { orderBy: { createdAt: "asc" } },
            interviews: true,
          },
          orderBy: { appliedAt: "desc" },
        },
        savedJobs: { include: { job: { select: { id: true, title: true } } } },
      },
    });
    if (!profile) return NextResponse.json({ ok: false, error: "Profile not found." }, { status: 404 });
    const notifications = await prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    await audit({ actorId: session.userId, action: "data.exported", entityType: "User", entityId: session.userId });
    return NextResponse.json(
      {
        exportedAt: new Date().toISOString(),
        user: { name: session.name, email: session.email, role: session.role },
        profile,
        notifications,
      },
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="hirerank-my-data.json"',
        },
      },
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: err.code === "UNAUTHENTICATED" ? 401 : 403 });
    }
    console.error("[api] candidate export:", err);
    return NextResponse.json({ ok: false, error: "Export failed." }, { status: 500 });
  }
}
