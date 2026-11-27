import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile, AuthError } from "@/lib/auth/guards";
import { validateResumeFile, storeResumeFile, UploadValidationError } from "@/lib/storage/files";
import { extractText, ExtractionError } from "@/services/resume/extraction/extract";
import { parseResumeText } from "@/services/resume/parsing/parse";
import { checkRateLimit, clientKey } from "@/lib/security/rate-limit";
import { audit } from "@/services/audit";

// POST multipart/form-data with field "file".
export async function POST(request: Request) {
  if (!checkRateLimit(clientKey(request, "resume-upload"), { limit: 10, windowMs: 60_000 })) {
    return NextResponse.json({ ok: false, error: "Too many uploads. Please wait a minute." }, { status: 429 });
  }
  let candidateId: string;
  let userId: string;
  try {
    const res = await requireCandidateProfile();
    candidateId = res.candidateId;
    userId = res.session.userId;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
    }
    throw err;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: "Expected multipart form data." }, { status: 400 });
  }
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "No file provided. Upload a PDF or DOCX resume." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let validated;
  try {
    validated = validateResumeFile(file.name, file.type, buffer);
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
    }
    throw err;
  }

  // Persist the file under a random name.
  const storagePath = await storeResumeFile(validated.fileType, validated.buffer);

  // Create the DB record first (PENDING), then run the pipeline.
  const existingCount = await prisma.resume.count({ where: { candidateId } });
  const resume = await prisma.resume.create({
    data: {
      candidateId,
      originalFilename: file.name.slice(0, 255),
      storagePath,
      fileType: validated.fileType,
      fileSize: validated.size,
      parsingStatus: "PENDING",
      isDefault: existingCount === 0, // first resume becomes default
    },
  });

  try {
    const text = await extractText(validated.fileType, validated.buffer);
    const parsed = parseResumeText(text);
    await prisma.resume.update({
      where: { id: resume.id },
      data: { extractedText: text.slice(0, 200_000), parsedData: parsed, parsingStatus: "COMPLETED" },
    });
    await audit({ actorId: userId, action: "resume.uploaded", entityType: "Resume", entityId: resume.id, metadata: { fileType: validated.fileType, size: validated.size } });
    return NextResponse.json({
      ok: true,
      resumeId: resume.id,
      parsingStatus: "COMPLETED",
      unknownFields: parsed.unknownFields,
      message: "Resume uploaded and parsed.",
    });
  } catch (err) {
    const message = err instanceof ExtractionError ? err.message : "Unexpected parsing error.";
    await prisma.resume.update({
      where: { id: resume.id },
      data: { parsingStatus: "FAILED", parsingError: message.slice(0, 500) },
    });
    return NextResponse.json({
      ok: true,
      resumeId: resume.id,
      parsingStatus: "FAILED",
      error: message,
      message: "The file was saved but could not be parsed automatically. You can still use it for applications.",
    });
  }
}
