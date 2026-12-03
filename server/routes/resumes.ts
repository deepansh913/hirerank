import { Router } from "express";
import multer from "multer";
import { prisma } from "@/lib/db/prisma";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { getSession } from "@/lib/auth/session";
import {
  validateResumeFile,
  storeResumeFile,
  readResumeFile,
  UploadValidationError,
} from "@/lib/storage/files";
import { extractText, ExtractionError } from "@/services/resume/extraction/extract";
import { parseResumeText } from "@/services/resume/parsing/parse";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { audit } from "@/services/audit";
import { authStatus, clientIp, json } from "../lib/http";

/** Memory storage — the buffer is validated and written by `storeResumeFile`. */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
});

export const resumesRouter = Router();

// POST /api/resumes/upload — multipart/form-data with field "file".
resumesRouter.post("/upload", upload.single("file"), async (req, res) => {
  if (!checkRateLimit(`resume-upload:${clientIp(req)}`, { limit: 10, windowMs: 60_000 })) {
    json(res, 429, { ok: false, error: "Too many uploads. Please wait a minute." });
    return;
  }

  let candidateId: string;
  let userId: string;
  try {
    const r = await requireCandidateProfile();
    candidateId = r.candidateId;
    userId = r.session.userId;
  } catch (err) {
    const status = authStatus(err);
    if (status) {
      json(res, status, { ok: false, error: "Sign in required." });
      return;
    }
    throw err;
  }

  if (!req.file) {
    json(res, 400, { ok: false, error: "No file provided. Upload a PDF or DOCX resume." });
    return;
  }

  const file = req.file;
  let validated;
  try {
    validated = validateResumeFile(file.originalname, file.mimetype, file.buffer);
  } catch (err) {
    if (err instanceof UploadValidationError) {
      json(res, 400, { ok: false, error: err.message });
      return;
    }
    throw err;
  }

  const storagePath = await storeResumeFile(validated.fileType, validated.buffer);

  const existingCount = await prisma.resume.count({ where: { candidateId } });
  const resume = await prisma.resume.create({
    data: {
      candidateId,
      originalFilename: file.originalname.slice(0, 255),
      storagePath,
      fileType: validated.fileType,
      fileSize: validated.size,
      parsingStatus: "PENDING",
      isDefault: existingCount === 0,
    },
  });

  try {
    const text = await extractText(validated.fileType, validated.buffer);
    const parsed = parseResumeText(text);
    await prisma.resume.update({
      where: { id: resume.id },
      data: { extractedText: text.slice(0, 200_000), parsedData: parsed, parsingStatus: "COMPLETED" },
    });
    await audit({
      actorId: userId,
      action: "resume.uploaded",
      entityType: "Resume",
      entityId: resume.id,
      metadata: { fileType: validated.fileType, size: validated.size },
    });
    json(res, 200, {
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
    json(res, 200, {
      ok: true,
      resumeId: resume.id,
      parsingStatus: "FAILED",
      error: message,
      message: "The file was saved but could not be parsed automatically. You can still use it for applications.",
    });
  }
});

// GET /api/resumes/:id/download — authenticated, authorization-checked.
resumesRouter.get("/:id/download", async (req, res) => {
  const session = await getSession();
  if (!session) {
    json(res, 401, { ok: false, error: "Sign in required." });
    return;
  }

  const resume = await prisma.resume.findUnique({
    where: { id: req.params.id },
    include: { candidate: true, applications: { include: { job: true } } },
  });
  if (!resume) {
    json(res, 404, { ok: false, error: "Resume not found." });
    return;
  }

  let allowed = false;
  if (session.role === "CANDIDATE") {
    allowed = resume.candidate.userId === session.userId;
  } else if (session.role === "HR") {
    const hr = await prisma.hRProfile.findUnique({ where: { userId: session.userId } });
    allowed = Boolean(hr && resume.applications.some((a) => a.job.companyId === hr.companyId));
  }
  if (!allowed) {
    json(res, 403, { ok: false, error: "You do not have access to this resume." });
    return;
  }

  try {
    const buffer = await readResumeFile(resume.storagePath);
    await audit({ actorId: session.userId, action: "resume.downloaded", entityType: "Resume", entityId: resume.id });
    const mime =
      resume.fileType === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    res.setHeader("Content-Type", mime);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(resume.originalFilename)}"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(buffer);
  } catch (err) {
    if (err instanceof UploadValidationError) {
      json(res, 410, { ok: false, error: "Stored file is unavailable." });
      return;
    }
    console.error("[api] resume download:", err);
    json(res, 500, { ok: false, error: "Could not read the file." });
  }
});