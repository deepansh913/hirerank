// Shared helpers for integration tests.
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";

/** Wipe all tables in FK-safe order. */
export async function resetDb() {
  await prisma.$transaction([
    prisma.chatMessage.deleteMany(),
    prisma.chatConversation.deleteMany(),
    prisma.learningResource.deleteMany(),
    prisma.roadmapProgress.deleteMany(),
    prisma.roadmapTask.deleteMany(),
    prisma.roadmapPhase.deleteMany(),
    prisma.careerRoadmap.deleteMany(),
    prisma.candidateSkill.deleteMany(),
    prisma.candidateProject.deleteMany(),
    prisma.resumeDocument.deleteMany(),
    prisma.aIUsageLog.deleteMany(),
    prisma.applicationScore.deleteMany(),
    prisma.candidateNote.deleteMany(),
    prisma.applicationStatusHistory.deleteMany(),
    prisma.interview.deleteMany(),
    prisma.application.deleteMany(),
    prisma.savedJob.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.resume.deleteMany(),
    prisma.job.deleteMany(),
    prisma.hRProfile.deleteMany(),
    prisma.candidateProfile.deleteMany(),
    prisma.company.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export const TEST_PASSWORD = "Password123";

export async function createCandidate(email: string, name = "Test Candidate") {
  const passwordHash = await hashPassword(TEST_PASSWORD);
  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "CANDIDATE",
      candidateProfile: { create: {} },
    },
    include: { candidateProfile: true },
  });
}

export async function createHr(email: string, companyName: string, name = "Test HR") {
  const passwordHash = await hashPassword(TEST_PASSWORD);
  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "HR",
      hrProfile: {
        create: {
          jobTitle: "Recruiter",
          company: { create: { name: companyName } },
        },
      },
    },
    include: { hrProfile: true },
  });
}

export async function createJob(companyId: string, createdById: string, overrides: Record<string, unknown> = {}) {
  return prisma.job.create({
    data: {
      companyId,
      createdById,
      title: "Backend Engineer",
      description: "Build backend services and APIs for our platform with modern tooling.",
      requiredSkills: ["TypeScript", "Node.js", "PostgreSQL"],
      preferredSkills: ["Docker", "AWS"],
      employmentType: "FULL_TIME",
      workplaceType: "REMOTE",
      experienceLevel: "MID",
      minExperienceYears: 2,
      status: "PUBLISHED",
      ...overrides,
    },
  });
}

export async function createResume(candidateProfileId: string, text: string) {
  return prisma.resume.create({
    data: {
      candidateId: candidateProfileId,
      originalFilename: "resume.pdf",
      storagePath: "storage/resumes/test.pdf",
      fileType: "pdf",
      fileSize: 1234,
      extractedText: text,
      parsedData: null,
      parsingStatus: "COMPLETED",
      isDefault: true,
    },
  });
}

// ── Minimal valid single-page PDF generator (ASCII only) ───────────────

function escapePdfText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export function makePdf(lines: string[]): Buffer {
  const content = [
    "BT",
    "/F1 11 Tf",
    "14 TL",
    "50 760 Td",
    ...lines.map((l, i) => (i === 0 ? `(${escapePdfText(l)}) Tj` : `T* (${escapePdfText(l)}) Tj`)),
    "ET",
  ].join("\n");
  const objects: Record<number, string> = {
    1: "<< /Type /Catalog /Pages 2 0 R >>",
    2: "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    3: "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    4: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    5: `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  };
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 1; i <= 5; i++) {
    offsets[i] = Buffer.byteLength(pdf, "latin1");
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
