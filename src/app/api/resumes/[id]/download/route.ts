import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { readResumeFile, UploadValidationError } from "@/lib/storage/files";
import { audit } from "@/services/audit";

// Authenticated, authorization-checked resume download.
// - Candidates can download only their own resumes.
// - HR users can download resumes attached to applications of their company's jobs.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const resume = await prisma.resume.findUnique({
    where: { id },
    include: {
      candidate: true,
      applications: { include: { job: true } },
    },
  });
  if (!resume) {
    return NextResponse.json({ ok: false, error: "Resume not found." }, { status: 404 });
  }

  let allowed = false;
  if (session.role === "CANDIDATE") {
    allowed = resume.candidate.userId === session.userId;
  } else if (session.role === "HR") {
    const hr = await prisma.hRProfile.findUnique({ where: { userId: session.userId } });
    allowed = Boolean(
      hr && resume.applications.some((a) => a.job.companyId === hr.companyId),
    );
  }
  if (!allowed) {
    return NextResponse.json({ ok: false, error: "You do not have access to this resume." }, { status: 403 });
  }

  try {
    const buffer = await readResumeFile(resume.storagePath);
    await audit({ actorId: session.userId, action: "resume.downloaded", entityType: "Resume", entityId: resume.id });
    const mime =
      resume.fileType === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(resume.originalFilename)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ ok: false, error: "Stored file is unavailable." }, { status: 410 });
    }
    console.error("[api] resume download:", err);
    return NextResponse.json({ ok: false, error: "Could not read the file." }, { status: 500 });
  }
}
