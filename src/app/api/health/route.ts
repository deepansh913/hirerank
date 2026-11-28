import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

// GET /api/health — public diagnostic endpoint.
// Never returns secrets: only booleans for env vars, DB connectivity and row counts.
// Use it to verify a deployment: https://<app>.vercel.app/api/health
function redact(message: string): string {
  return message.replace(/[a-z][a-z0-9+.-]*:\/\/[^\s]+/gi, "<url>").slice(0, 200);
}

export async function GET() {
  const envStatus = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    SESSION_SECRET: Boolean(process.env.SESSION_SECRET),
    SESSION_MAX_AGE: Boolean(process.env.SESSION_MAX_AGE),
    MAX_RESUME_SIZE_MB: Boolean(process.env.MAX_RESUME_SIZE_MB),
    RESUME_STORAGE_DIR: process.env.RESUME_STORAGE_DIR ?? "storage/resumes (default)",
    OLLAMA_BASE_URL: Boolean(process.env.OLLAMA_BASE_URL),
  };

  let db: { ok: boolean; error?: string; users?: number; companies?: number; jobs?: number; applications?: number } = {
    ok: false,
  };
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [users, companies, jobs, applications] = await Promise.all([
      prisma.user.count(),
      prisma.company.count(),
      prisma.job.count(),
      prisma.application.count(),
    ]);
    db = { ok: true, users, companies, jobs, applications };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    let hint = redact(message);
    if (/Environment variable not found: DATABASE_URL/i.test(message)) {
      hint = "DATABASE_URL is not set in the environment";
    } else if (/can't reach database server|Could not connect/i.test(message)) {
      hint = "Cannot reach the database — check DATABASE_URL host/port and network access";
    } else if (/does not exist|no such table/i.test(message)) {
      hint = "Database schema is missing — run prisma db push / migrate deploy against this DATABASE_URL";
    }
    db = { ok: false, error: hint };
  }

  return NextResponse.json({
    ok: db.ok && envStatus.DATABASE_URL && envStatus.SESSION_SECRET,
    service: "hirerank",
    env: envStatus,
    db,
    time: new Date().toISOString(),
  });
}
