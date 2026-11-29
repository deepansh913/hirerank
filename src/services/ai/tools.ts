// Recruiter AI tools: interview-question generator and email drafter.
//
// Both run on the same provider stack as the Career Copilot (Gemini or local
// Ollama) and fall back to deterministic, clearly-labelled templates when no
// provider answers — never pretend AI wrote something it didn't.
//
// Scoping: every call is verified against the HR user's company. Cross-company
// access throws NOT_FOUND (same rule as the rest of the HR area).

import { prisma } from "@/lib/db/prisma";
import { checkAssistantStatus, streamFromActiveProvider } from "@/services/assistant/provider";
import { normalizeSkillList } from "@/services/ranking/skills";
import type { ChatMessageInput } from "@/lib/types";

export class AiToolError extends Error {
  code: "NOT_FOUND" | "VALIDATION";
  constructor(code: AiToolError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export const EMAIL_PURPOSES = ["REJECTION", "INTERVIEW_INVITE", "OFFER", "FOLLOW_UP"] as const;
export type EmailPurpose = (typeof EMAIL_PURPOSES)[number];

export const PURPOSE_LABEL: Record<EmailPurpose, string> = {
  REJECTION: "Respectful rejection",
  INTERVIEW_INVITE: "Interview invitation",
  OFFER: "Job offer",
  FOLLOW_UP: "Follow-up / next steps",
};

export interface AiToolResult {
  text: string;
  provider: "GEMINI" | "OLLAMA" | "FALLBACK";
  model: string | null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
}

/** Load an application the HR user is allowed to see (company-scoped). */
async function loadScopedApplication(hrUserId: string, applicationId: string) {
  const hr = await prisma.hRProfile.findUnique({ where: { userId: hrUserId }, select: { companyId: true } });
  if (!hr) throw new AiToolError("NOT_FOUND", "No company profile linked to this account.");
  const application = await prisma.application.findFirst({
    where: { id: applicationId, job: { companyId: hr.companyId } },
    include: {
      job: { select: { title: true, company: { select: { name: true } }, requiredSkills: true, preferredSkills: true, description: true } },
      candidate: { select: { user: { select: { name: true, email: true } } } },
      resume: { select: { extractedText: true } },
      score: { select: { overallScore: true, matchedSkills: true, missingSkills: true } },
    },
  });
  if (!application) throw new AiToolError("NOT_FOUND", "Application not found.");
  return application;
}

async function runTool(systemPrompt: string, userPrompt: string): Promise<AiToolResult> {
  const status = await checkAssistantStatus({ probeModel: false });
  if (status.available) {
    const messages: ChatMessageInput[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ];
    try {
      const stream = streamFromActiveProvider({ messages });
      let step = await stream.next();
      let full = "";
      while (!step.done) {
        full += step.value;
        step = await stream.next();
      }
      if (full.trim().length > 0) {
        return { text: full.trim(), provider: status.provider === "GEMINI" ? "GEMINI" : "OLLAMA", model: status.model };
      }
    } catch {
      // fall through to the deterministic fallback
    }
  }
  return { text: "", provider: "FALLBACK", model: null };
}

// ── Interview questions ─────────────────────────────────────────────────

const QUESTION_SYSTEM = [
  "You are an interview coach for recruiters. Given a job and a candidate's resume,",
  "generate 8 targeted interview questions: a mix of behavioral (STAR-style),",
  "technical (tied to the job's required skills), and situational questions.",
  "For each question add one line on what a strong answer includes.",
  "Never ask about age, gender, nationality, family or any personal characteristic.",
  "Return Markdown: a numbered list, each question bold, then a 'Look for:' line.",
].join("\n");

export async function generateInterviewQuestions(hrUserId: string, applicationId: string): Promise<AiToolResult> {
  const app = await loadScopedApplication(hrUserId, applicationId);
  const required = asStringArray(app.job.requiredSkills);
  const missing = asStringArray(app.score?.missingSkills);

  const userPrompt = [
    `JOB: ${app.job.title} at ${app.job.company.name}`,
    `REQUIRED SKILLS: ${required.join(", ") || "none listed"}`,
    `PREFERRED SKILLS: ${asStringArray(app.job.preferredSkills).join(", ") || "none listed"}`,
    `CANDIDATE: ${app.candidate.user.name}`,
    `MATCHED SKILLS: ${asStringArray(app.score?.matchedSkills).join(", ") || "none"}`,
    `MISSING SKILLS: ${missing.join(", ") || "none"}`,
    `SCORE: ${app.score ? Math.round(app.score.overallScore) : "n/a"}/100`,
    "",
    "RESUME EXCERPT:",
    (app.resume.extractedText ?? "").replace(/\s+/g, " ").slice(0, 2500),
  ].join("\n");

  const ai = await runTool(QUESTION_SYSTEM, userPrompt);
  if (ai.text) return ai;

  // Deterministic fallback — derived from the real job + resume data.
  const lines: string[] = [
    `> ⚠️ **AI is offline** — these are rule-based questions generated from the job requirements and the candidate's resume, not model output.`,
    "",
    `**Interview plan — ${app.candidate.user.name} for ${app.job.title}**`,
    "",
  ];
  let n = 1;
  for (const skill of normalizeSkillList(required).slice(0, 4)) {
    lines.push(`${n}. **Describe a project where you used ${skill}. What was your specific contribution?**`);
    lines.push(`   - Look for: concrete ownership, measurable outcome, and depth beyond syntax.`);
    n++;
  }
  lines.push(`${n}. **Tell me about a time you debugged a hard production problem. Walk me through your process.**`);
  lines.push(`   - Look for: structured troubleshooting, tooling, and communication.`);
  n++;
  lines.push(`${n}. **Describe a time you disagreed with a teammate on a technical decision. How did you resolve it?**`);
  lines.push(`   - Look for: evidence-based reasoning and collaboration, not compliance.`);
  n++;
  if (missing.length > 0) {
    lines.push(`${n}. **This role uses ${missing.slice(0, 3).join(", ")}, which isn't in your resume. How would you get up to speed?**`);
    lines.push(`   - Look for: honest self-assessment and a concrete learning plan.`);
    n++;
  }
  lines.push(`${n}. **What questions do you have about the role or the team?**`);
  lines.push(`   - Look for: genuine curiosity about the work, not just compensation.`);
  return { text: lines.join("\n"), provider: "FALLBACK", model: null };
}

// ── Email drafter ───────────────────────────────────────────────────────

const EMAIL_SYSTEM = [
  "You are an assistant that helps recruiters write candidate emails.",
  "Write a warm, professional, concise email (under 180 words) with a subject line.",
  "Be respectful and specific. Never mention age, gender, nationality or any",
  "personal characteristic. Never promise an outcome you cannot guarantee.",
  "Return Markdown: 'Subject: ...' then a blank line, then the body.",
].join("\n");

export async function draftCandidateEmail(
  hrUserId: string,
  applicationId: string,
  purpose: string,
): Promise<AiToolResult> {
  if (!EMAIL_PURPOSES.includes(purpose as EmailPurpose)) {
    throw new AiToolError("VALIDATION", `Invalid email purpose: ${purpose}`);
  }
  const app = await loadScopedApplication(hrUserId, applicationId);
  const label = PURPOSE_LABEL[purpose as EmailPurpose];
  const matched = asStringArray(app.score?.matchedSkills);

  const userPrompt = [
    `PURPOSE: ${label}`,
    `CANDIDATE: ${app.candidate.user.name}`,
    `ROLE: ${app.job.title} at ${app.job.company.name}`,
    `CURRENT STAGE: ${app.status}`,
    matched.length > 0 ? `STRENGTHS OBSERVED: ${matched.slice(0, 6).join(", ")}` : "",
    "",
    "Write the email.",
  ].filter(Boolean).join("\n");

  const ai = await runTool(EMAIL_SYSTEM, userPrompt);
  if (ai.text) return ai;

  // Deterministic fallback template.
  const name = app.candidate.user.name.split(" ")[0];
  const role = app.job.title;
  const company = app.job.company.name;
  let subject: string;
  let body: string;
  switch (purpose as EmailPurpose) {
    case "REJECTION":
      subject = `Update on your application for ${role}`;
      body = `Hi ${name},\n\nThank you for taking the time to apply for the ${role} role and for your interest in ${company}. After careful review, we've decided to move forward with other candidates whose experience more closely matches this particular position.\n\nThis is not a reflection of your abilities — the bar for this role was specific, and we genuinely appreciated learning about your background. We'd be glad to consider you for future openings that fit your profile.\n\nWe wish you every success in your search.\n\nWarm regards,\nThe ${company} Hiring Team`;
      break;
    case "INTERVIEW_INVITE":
      subject = `Interview invitation — ${role} at ${company}`;
      body = `Hi ${name},\n\nThank you for applying for the ${role} role at ${company}. We've reviewed your application and would love to learn more about you.\n\nWe'd like to invite you to an interview. Please reply with two or three time slots that work for you over the next week, and we'll confirm one and share the details.\n\nThe conversation will cover your experience, a technical discussion relevant to the role, and time for your questions about the team and the work.\n\nWe look forward to speaking with you.\n\nBest regards,\nThe ${company} Hiring Team`;
      break;
    case "OFFER":
      subject = `An offer for you — ${role} at ${company}`;
      body = `Hi ${name},\n\nIt is our pleasure to offer you the ${role} position at ${company}. Throughout the process you demonstrated exactly the skills and collaboration we were looking for, and the team is excited to work with you.\n\nWe will follow up shortly with the full offer details, including compensation, start date and next steps. In the meantime, please don't hesitate to reach out with any questions.\n\nCongratulations, and welcome aboard!\n\nWarm regards,\nThe ${company} Hiring Team`;
      break;
    default:
      subject = `Following up on your application — ${role}`;
      body = `Hi ${name},\n\nI hope you're doing well. I wanted to follow up on your application for the ${role} role at ${company} and let you know that it is still under active review.\n\nWe expect to have an update for you within the next week. If anything changes on your side in the meantime, just reply to this email.\n\nThanks again for your patience and interest.\n\nBest regards,\nThe ${company} Hiring Team`;
  }
  const text = `> ⚠️ **AI is offline** — this is a rule-based template, not model output. Edit it to sound like you.\n\n**Subject:** ${subject}\n\n${body}`;
  return { text, provider: "FALLBACK", model: null };
}