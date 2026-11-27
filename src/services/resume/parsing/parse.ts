// Heuristic resume parser. Extracts structured data from plain resume text.
// Fault-tolerant by design: anything it cannot determine is reported in
// `unknownFields` — the parser never invents data.

import type {
  EducationEntry,
  ExperienceEntry,
  ParsedResume,
  ProjectEntry,
} from "@/lib/types";
import { normalizeSkill, SKILL_DICTIONARY } from "@/services/ranking/skills";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3}[\s.-]?\d{3,4}[\s.-]?\d{4}/;
const YEARS_RE = /(\d{1,2})\+?\s*(?:years|yrs)\s*(?:of)?\s*(?:professional\s*)?(?:experience|exp)/i;

const SECTION_HEADERS: [RegExp, string][] = [
  [/^(work\s+)?experience\b|^employment\s+history|^professional\s+experience/i, "experience"],
  [/^education(al)?\s*(background|history)?\b|^academic/i, "education"],
  [/^projects?\b|^personal\s+projects?|^selected\s+projects?/i, "projects"],
  [/^certifications?\b|^licenses?\b|^credentials\b/i, "certifications"],
  [/^skills?\b|^technical\s+skills?|^core\s+competencies|^technologies\b/i, "skills"],
  [/^languages?\b/i, "languages"],
  [/^summary\b|^profile\b|^objective\b|^about\s+me\b/i, "summary"],
];

function splitSections(text: string): Map<string, string> {
  const lines = text.split(/\r?\n/);
  const sections = new Map<string, string>();
  let current: string | null = null;
  const buckets = new Map<string, string[]>();
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const header = SECTION_HEADERS.find(([re]) => re.test(line) && line.length < 60);
    if (header) {
      current = header[1];
      if (!buckets.has(current)) buckets.set(current, []);
      continue;
    }
    if (current) buckets.get(current)!.push(line);
    else {
      if (!buckets.has("__header__")) buckets.set("__header__", []);
      buckets.get("__header__")!.push(line);
    }
  }
  for (const [k, v] of buckets) sections.set(k, v.join("\n"));
  return sections;
}

function extractEmail(text: string): string | null {
  return text.match(EMAIL_RE)?.[0] ?? null;
}

function extractPhone(text: string): string | null {
  const m = text.match(PHONE_RE);
  return m ? m[0].trim() : null;
}

function extractName(text: string, email: string | null): string | null {
  const head = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 4);
  for (const line of head) {
    // Skip lines that look like contact info or section headers.
    if (EMAIL_RE.test(line) && line.length < 60) continue;
    if (PHONE_RE.test(line) && line.length < 40) continue;
    if (/^(resume|curriculum vitae|cv)\b/i.test(line)) continue;
    const words = line.replace(/[^a-zA-Z .'-]/g, " ").trim().split(/\s+/);
    if (words.length >= 2 && words.length <= 5 && words.every((w) => /^[A-Z][a-zA-Z.'-]*$/.test(w) || w === "&")) {
      return line.replace(/[^a-zA-Z .'-]/g, "").trim();
    }
  }
  // Fall back to the local part of the email.
  if (email) {
    const local = email.split("@")[0];
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length >= 1) {
      return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
    }
  }
  return null;
}

function extractLocation(text: string): string | null {
  // Look for "City, ST" or "City, Country" patterns in the first lines.
  const head = text.split(/\r?\n/).slice(0, 6).join(" ");
  const m = head.match(/\b([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?),\s*([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]{2,})?)\b/);
  return m ? `${m[1]}, ${m[2]}` : null;
}

function extractYearsOfExperience(text: string, experienceSection: string): number | null {
  const explicit = text.match(YEARS_RE) ?? experienceSection.match(YEARS_RE);
  if (explicit) return Math.min(60, Number.parseInt(explicit[1], 10));
  // Estimate from date ranges like 2019 - 2023 in the experience section.
  const years = new Set<number>();
  const rangeRe = /\b(19|20)\d{2}\b/g;
  let m: RegExpExecArray | null;
  while ((m = rangeRe.exec(experienceSection)) !== null) {
    years.add(Number.parseInt(m[0], 10));
  }
  if (years.size >= 2) {
    const min = Math.min(...years);
    const max = Math.max(...years);
    const span = max - min;
    if (span >= 0 && span <= 50) return span;
  }
  return null;
}

function extractSkills(text: string, skillsSection: string): string[] {
  const haystack = `${skillsSection}\n${text}`;
  const found = new Set<string>();
  for (const skill of SKILL_DICTIONARY) {
    if (skillMentions(haystack, skill)) found.add(skill);
  }
  // Also pick up comma/bullet separated entries from the skills section.
  if (skillsSection) {
    for (const line of skillsSection.split(/\r?\n/)) {
      for (const part of line.split(/[,•|·;\/]/)) {
        const cleaned = part.trim().replace(/^[-*•]\s*/, "").replace(/\s*\(.*?\)\s*$/, "").trim();
        if (cleaned.length >= 2 && cleaned.length <= 40 && /[a-zA-Z]/.test(cleaned)) {
          const normalized = normalizeSkill(cleaned);
          if (normalized && !found.has(normalized)) found.add(cleaned);
        }
      }
    }
  }
  return [...found].slice(0, 60);
}

/** Word-boundary aware check whether a skill is mentioned in text. */
export function skillMentions(text: string, skill: string): boolean {
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
  return re.test(text);
}

function parseExperience(section: string): ExperienceEntry[] {
  const entries: ExperienceEntry[] = [];
  const lines = section.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const dateRangeRe = /((?:19|20)\d{2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{0,4}\s*[-–—to]+\s*((?:19|20)\d{2}|present|current|now)/i;
  let current: ExperienceEntry | null = null;
  for (const line of lines) {
    const range = line.match(dateRangeRe);
    const titleMatch = line.match(/^[-*•]?\s*([A-Z][^|•\n]{2,60}?)\s*(?:[|•]\s*(.+))?$/);
    if (range && titleMatch) {
      if (current) entries.push(current);
      current = {
        title: titleMatch[1].trim(),
        company: (titleMatch[2] ?? "").trim(),
        startDate: range[0].split(/[-–—to]+/i)[0]?.trim() ?? null,
        endDate: range[0].split(/[-–—to]+/i)[1]?.trim() ?? null,
        description: null,
      };
    } else if (current) {
      current.description = current.description ? `${current.description} ${line}` : line;
    }
  }
  if (current) entries.push(current);
  return entries.slice(0, 20);
}

function parseEducation(section: string): EducationEntry[] {
  const entries: EducationEntry[] = [];
  const lines = section.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const degreeRe = /(bachelor|master|ph\.?d|doctorate|associate|b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|b\.?a|m\.?a|mba|diploma|high school)/i;
  let current: EducationEntry | null = null;
  for (const line of lines) {
    if (degreeRe.test(line)) {
      if (current) entries.push(current);
      const parts = line.split(/[,|•]/).map((p) => p.trim());
      current = {
        degree: parts.find((p) => degreeRe.test(p)) ?? parts[0],
        institution: parts[1] ?? "",
        startDate: line.match(/\b(19|20)\d{2}\b/)?.[0] ?? null,
        endDate: line.match(/\b(19|20)\d{2}\b/g)?.[1] ?? null,
      };
    }
  }
  if (current) entries.push(current);
  return entries.slice(0, 10);
}

function parseProjects(section: string): ProjectEntry[] {
  const entries: ProjectEntry[] = [];
  const lines = section.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let current: ProjectEntry | null = null;
  for (const line of lines) {
    if (/^[-*•]/.test(line) || (line.length < 60 && !line.endsWith("."))) {
      if (current) entries.push(current);
      current = {
        name: line.replace(/^[-*•]\s*/, "").split(/[|•—–-]/)[0].trim().slice(0, 100),
        description: null,
        technologies: [],
      };
    } else if (current) {
      current.description = current.description ? `${current.description} ${line}` : line;
    }
  }
  if (current) entries.push(current);
  return entries.slice(0, 15).map((p) => ({
    ...p,
    technologies: extractSkills(p.description ?? "", p.name).slice(0, 10),
  }));
}

function parseCertifications(section: string): string[] {
  return section
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter((l) => l.length > 3 && l.length < 120)
    .slice(0, 20);
}

function parseLanguages(section: string): string[] {
  return section
    .split(/[,;\n]/)
    .map((l) => l.replace(/^[-*•]\s*/, "").replace(/\(.*?\)/g, "").trim())
    .filter((l) => l.length > 1 && l.length < 40)
    .slice(0, 15);
}

/**
 * Parse raw resume text into structured data. Never throws on odd input.
 */
export function parseResumeText(text: string): ParsedResume {
  const unknownFields: string[] = [];
  const sections = splitSections(text);
  const header = sections.get("__header__") ?? "";
  const experienceSection = sections.get("experience") ?? "";
  const educationSection = sections.get("education") ?? "";
  const projectsSection = sections.get("projects") ?? "";
  const certificationsSection = sections.get("certifications") ?? "";
  const skillsSection = sections.get("skills") ?? "";
  const languagesSection = sections.get("languages") ?? "";
  const summarySection = sections.get("summary") ?? "";

  const email = extractEmail(text);
  const phone = extractPhone(text);
  const name = extractName(header || text, email);
  const location = extractLocation(header || text);
  const yearsOfExperience = extractYearsOfExperience(text, experienceSection);
  const skills = extractSkills(text, skillsSection);
  const experience = parseExperience(experienceSection);
  const education = parseEducation(educationSection);
  const projects = parseProjects(projectsSection);
  const certifications = parseCertifications(certificationsSection);
  const languages = parseLanguages(languagesSection);
  const summary = summarySection ? summarySection.split(/\r?\n/).slice(0, 6).join(" ").slice(0, 1000) : null;

  if (!name) unknownFields.push("name");
  if (!email) unknownFields.push("email");
  if (!phone) unknownFields.push("phone");
  if (!location) unknownFields.push("location");
  if (yearsOfExperience === null) unknownFields.push("yearsOfExperience");
  if (skills.length === 0) unknownFields.push("skills");
  if (experience.length === 0) unknownFields.push("experience");
  if (education.length === 0) unknownFields.push("education");
  if (!summary) unknownFields.push("summary");

  return {
    name,
    email,
    phone,
    location,
    summary,
    skills,
    yearsOfExperience,
    experience,
    education,
    projects,
    certifications,
    languages,
    unknownFields,
  };
}
