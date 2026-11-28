// Resume Maker service — structured resumes authored in-app.
//
// Content is validated with Zod before storage (Json column). Ownership is
// always scoped to the signed-in candidate; cross-user access → NOT_FOUND.
// Export is the browser's print-to-PDF (see ResumePreview + globals.css
// print rules) — no server-side PDF dependency.

import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { RESUME_TEMPLATES, type ResumeContent, type ResumeTemplate } from "@/lib/types";

export class ResumeBuilderError extends Error {
  code: "NOT_FOUND" | "VALIDATION";
  constructor(code: ResumeBuilderError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

// ── Validation ──────────────────────────────────────────────────────────

const MAX = { title: 120, text: 2000, bullet: 500, url: 500, items: 20, bullets: 12, skills: 40 };

const linkSchema = z.object({
  label: z.string().trim().max(60).default(""),
  url: z.string().trim().max(MAX.url).default(""),
});

const experienceSchema = z.object({
  role: z.string().trim().max(MAX.text).default(""),
  company: z.string().trim().max(MAX.text).default(""),
  location: z.string().trim().max(MAX.text).default(""),
  start: z.string().trim().max(40).default(""),
  end: z.string().trim().max(40).default(""),
  bullets: z.array(z.string().trim().max(MAX.bullet)).max(MAX.bullets).default([]),
});

const educationSchema = z.object({
  degree: z.string().trim().max(MAX.text).default(""),
  institution: z.string().trim().max(MAX.text).default(""),
  start: z.string().trim().max(40).default(""),
  end: z.string().trim().max(40).default(""),
  detail: z.string().trim().max(MAX.text).default(""),
});

const projectSchema = z.object({
  name: z.string().trim().max(MAX.text).default(""),
  description: z.string().trim().max(MAX.text).default(""),
  tech: z.string().trim().max(MAX.text).default(""),
  url: z.string().trim().max(MAX.url).default(""),
});

const certificationSchema = z.object({
  name: z.string().trim().max(MAX.text).default(""),
  issuer: z.string().trim().max(MAX.text).default(""),
  year: z.string().trim().max(10).default(""),
});

export const resumeContentSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required.").max(MAX.text),
  email: z.string().trim().max(200).default(""),
  phone: z.string().trim().max(60).default(""),
  location: z.string().trim().max(MAX.text).default(""),
  links: z.array(linkSchema).max(6).default([]),
  summary: z.string().trim().max(MAX.text).default(""),
  experience: z.array(experienceSchema).max(MAX.items).default([]),
  education: z.array(educationSchema).max(MAX.items).default([]),
  skills: z.array(z.string().trim().max(60)).max(MAX.skills).default([]),
  projects: z.array(projectSchema).max(MAX.items).default([]),
  certifications: z.array(certificationSchema).max(MAX.items).default([]),
});

export function emptyResumeContent(): ResumeContent {
  return {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    links: [],
    summary: "",
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
  };
}

export function parseResumeContent(value: unknown): ResumeContent {
  const parsed = resumeContentSchema.safeParse(value);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new ResumeBuilderError("VALIDATION", first ? `${first.path.join(".")}: ${first.message}` : "Invalid resume content.");
  }
  return parsed.data as ResumeContent;
}

// ── CRUD (ownership-scoped) ─────────────────────────────────────────────

export async function listResumeDocuments(candidateId: string) {
  return prisma.resumeDocument.findMany({
    where: { candidateId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getResumeDocument(candidateId: string, id: string) {
  const doc = await prisma.resumeDocument.findFirst({ where: { id, candidateId } });
  if (!doc) throw new ResumeBuilderError("NOT_FOUND", "Resume not found.");
  return doc;
}

/** Prefill a new resume from the candidate's profile (best-effort). */
export async function prefillFromProfile(candidateId: string): Promise<ResumeContent> {
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
    include: { user: { select: { name: true, email: true } } },
  });
  if (!profile) return emptyResumeContent();
  const asArray = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const skills = asArray<string>(profile.skills);
  const experience = asArray<{ title: string; company: string; location: string; startDate: string; endDate: string; description: string }>(profile.experience);
  const education = asArray<{ degree: string; institution: string; startDate: string; endDate: string }>(profile.education);
  const projects = asArray<{ name: string; description: string; technologies: string; url: string }>(profile.projects);
  const certifications = asArray<{ name: string; issuer: string; year: string }>(profile.certifications);

  return {
    fullName: profile.user.name,
    email: profile.user.email,
    phone: profile.phone ?? "",
    location: profile.location ?? "",
    links: [
      profile.linkedinUrl ? { label: "LinkedIn", url: profile.linkedinUrl } : null,
      profile.githubUrl ? { label: "GitHub", url: profile.githubUrl } : null,
      profile.portfolioUrl ? { label: "Portfolio", url: profile.portfolioUrl } : null,
    ].filter((x): x is { label: string; url: string } => x !== null),
    summary: profile.summary ?? "",
    experience: experience.map((e) => ({
      role: e.title,
      company: e.company,
      location: e.location,
      start: e.startDate,
      end: e.endDate,
      bullets: e.description ? e.description.split("\n").filter(Boolean) : [],
    })),
    education: education.map((e) => ({
      degree: e.degree,
      institution: e.institution,
      start: e.startDate,
      end: e.endDate,
      detail: "",
    })),
    skills,
    projects: projects.map((p) => ({ name: p.name, description: p.description, tech: p.technologies, url: p.url })),
    certifications: certifications.map((c) => ({ name: c.name, issuer: c.issuer, year: c.year })),
  };
}

export async function createResumeDocument(
  candidateId: string,
  input: { title?: string; template?: string; content?: unknown; prefill?: boolean },
) {
  const title = (input.title ?? "").trim() || "Untitled resume";
  if (title.length > MAX.title) throw new ResumeBuilderError("VALIDATION", "Title is too long (max 120).");
  const template: ResumeTemplate = RESUME_TEMPLATES.includes(input.template as ResumeTemplate)
    ? (input.template as ResumeTemplate)
    : "CLASSIC";
  const content = input.prefill
    ? await prefillFromProfile(candidateId)
    : parseResumeContent(input.content ?? emptyResumeContent());
  return prisma.resumeDocument.create({
    data: { candidateId, title, template, content },
  });
}

export async function updateResumeDocument(
  candidateId: string,
  id: string,
  input: { title?: string; template?: string; content?: unknown },
) {
  const existing = await prisma.resumeDocument.findFirst({ where: { id, candidateId } });
  if (!existing) throw new ResumeBuilderError("NOT_FOUND", "Resume not found.");
  const data: { title?: string; template?: string; content?: ResumeContent } = {};
  if (input.title !== undefined) {
    const title = input.title.trim();
    if (!title || title.length > MAX.title) throw new ResumeBuilderError("VALIDATION", "Title must be 1–120 characters.");
    data.title = title;
  }
  if (input.template !== undefined) {
    if (!RESUME_TEMPLATES.includes(input.template as ResumeTemplate)) {
      throw new ResumeBuilderError("VALIDATION", `Invalid template: ${input.template}`);
    }
    data.template = input.template;
  }
  if (input.content !== undefined) data.content = parseResumeContent(input.content);
  return prisma.resumeDocument.update({ where: { id }, data });
}

export async function deleteResumeDocument(candidateId: string, id: string) {
  const existing = await prisma.resumeDocument.findFirst({ where: { id, candidateId } });
  if (!existing) throw new ResumeBuilderError("NOT_FOUND", "Resume not found.");
  await prisma.resumeDocument.delete({ where: { id } });
  return { ok: true };
}

/** Plain-text rendering (used for previews/copy and future ATS text export). */
export function resumeToText(content: ResumeContent): string {
  const lines: string[] = [content.fullName];
  const contact = [content.email, content.phone, content.location].filter(Boolean).join(" · ");
  if (contact) lines.push(contact);
  if (content.links.length > 0) lines.push(content.links.map((l) => `${l.label}: ${l.url}`).join(" · "));
  if (content.summary) lines.push("", "SUMMARY", content.summary);
  if (content.experience.length > 0) {
    lines.push("", "EXPERIENCE");
    for (const e of content.experience) {
      lines.push(`${e.role} — ${e.company}${e.location ? `, ${e.location}` : ""} (${e.start}–${e.end || "Present"})`);
      for (const b of e.bullets) lines.push(`- ${b}`);
    }
  }
  if (content.education.length > 0) {
    lines.push("", "EDUCATION");
    for (const e of content.education) lines.push(`${e.degree} — ${e.institution} (${e.start}–${e.end})`);
  }
  if (content.skills.length > 0) lines.push("", "SKILLS", content.skills.join(", "));
  if (content.projects.length > 0) {
    lines.push("", "PROJECTS");
    for (const p of content.projects) lines.push(`${p.name}${p.tech ? ` [${p.tech}]` : ""} — ${p.description}`);
  }
  if (content.certifications.length > 0) {
    lines.push("", "CERTIFICATIONS");
    for (const c of content.certifications) lines.push(`${c.name} — ${c.issuer} (${c.year})`);
  }
  return lines.join("\n");
}