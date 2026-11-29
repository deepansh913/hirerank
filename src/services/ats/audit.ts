// 100-point ATS Resume Audit — a deterministic, explainable check of how
// machine-readable a resume is. Pure function: same text → same audit.
//
// Categories (total 100):
//   Contact Details 15 · Standard Sections 25 · Skills Breadth 15
//   Impact & Results 20 · Ideal Length 10 · ATS Clarity 15
//
// Every lost point comes with an actionable tip. This is formatting/keyword
// guidance only — it never judges personal characteristics.

import { SKILL_DICTIONARY } from "@/services/ranking/skills";

export interface AtsAuditCategory {
  label: string;
  score: number;
  max: number;
}

export interface AtsAuditResult {
  total: number; // 0..100
  wordCount: number;
  detectedSkills: string[];
  breakdown: AtsAuditCategory[];
  tips: string[];
}

const ACTION_VERBS = [
  "built", "designed", "led", "improved", "reduced", "increased", "launched",
  "engineered", "optimized", "automated", "architected", "delivered", "created",
  "developed", "implemented", "scaled", "shipped", "migrated", "owned",
];

const WEAK_PHRASES = [
  "i am", "my responsibilities", "worked on", "responsible for",
  "helped with", "assisted with", "involved in", "tasked with",
];

function countMatches(text: string, patterns: RegExp[]): number {
  let n = 0;
  for (const re of patterns) {
    const m = text.match(re);
    if (m) n += m.length;
  }
  return n;
}

/** Detect known skills in the text using the platform skill dictionary. */
export function detectSkills(text: string): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const skill of SKILL_DICTIONARY) {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^a-z0-9+#])${escaped}([^a-z0-9+#]|$)`, "i");
    if (re.test(lower)) found.push(skill);
  }
  return found;
}

export function auditResumeText(resumeText: string): AtsAuditResult {
  const text = String(resumeText ?? "").trim();
  if (!text) {
    return {
      total: 0,
      wordCount: 0,
      detectedSkills: [],
      breakdown: [
        { label: "Contact Details", score: 0, max: 15 },
        { label: "Standard Sections", score: 0, max: 25 },
        { label: "Skills Breadth", score: 0, max: 15 },
        { label: "Impact & Results", score: 0, max: 20 },
        { label: "Ideal Length", score: 0, max: 10 },
        { label: "ATS Clarity", score: 0, max: 15 },
      ],
      tips: ["Upload or paste a resume to run the 100-point ATS Audit."],
    };
  }

  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const tips: string[] = [];

  // ── Contact Details (15) ───────────────────────────────────────────
  let contact = 0;
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) contact += 6;
  else tips.push("Add a professional email address (+6 pts).");
  if (/(\+?\d[\d\s-]{8,14}\d)/.test(text)) contact += 5;
  else tips.push("Add a phone number (+5 pts).");
  if (/(linkedin\.com|github\.com|portfolio)/i.test(text)) contact += 4;
  else tips.push("Add a LinkedIn or GitHub profile URL (+4 pts).");

  // ── Standard Sections (25) ─────────────────────────────────────────
  let sections = 0;
  if (/(experience|employment|work history)/i.test(lower)) sections += 8;
  else tips.push('Include an "Experience" heading (+8 pts).');
  if (/(education|university|b\.tech|bachelor|master|b\.sc|m\.sc)/i.test(lower)) sections += 6;
  else tips.push('Include an "Education" heading (+6 pts).');
  if (/(skills|technologies|technical stack)/i.test(lower)) sections += 6;
  else tips.push('Include a "Skills" heading (+6 pts).');
  if (/(projects|certifications|achievements)/i.test(lower)) sections += 5;
  else tips.push('Include a "Projects" heading (+5 pts).');

  // ── Skills Breadth (15) ───────────────────────────────────────────
  const detected = detectSkills(text);
  const skillsPts = Math.min(15, detected.length * 2);
  if (skillsPts < 12) {
    tips.push(`Detected ${detected.length} recognized skills. List more role-specific technologies (+${15 - skillsPts} pts).`);
  }

  // ── Impact & Results (20) ─────────────────────────────────────────
  // NOTE: the trailing guard is a lookahead, not \b — \b fails between a
  // unit and following punctuation ("40%," would not match with \b).
  const metrics = countMatches(text, [/\b\d+(\.\d+)?(%|\+|x|k|m|\$)(?![a-z0-9])/gi]);
  const verbs = countMatches(lower, ACTION_VERBS.map((v) => new RegExp(`\\b${v}\\b`, "g")));
  const impact = Math.min(10, metrics * 3) + Math.min(10, verbs * 2);
  if (metrics < 3) tips.push('Quantify achievements with numbers (e.g. "reduced latency by 40%") (+10 pts).');
  if (verbs < 4) tips.push("Start bullets with strong action verbs (Built, Engineered, Optimized) (+10 pts).");

  // ── Ideal Length (10) ──────────────────────────────────────────────
  let lengthPts = 10;
  if (words < 200) {
    lengthPts = 4;
    tips.push(`Resume is short (${words} words). Aim for 350–800 words (+6 pts).`);
  } else if (words < 350 || words > 950) {
    lengthPts = 7;
    tips.push(`Word count is ${words}. Ideal ATS length is 350–800 words (+3 pts).`);
  }

  // ── ATS Clarity (15) ───────────────────────────────────────────────
  let clarity = 15;
  const weakHits = WEAK_PHRASES.filter((p) => lower.includes(p)).length;
  if (weakHits > 0) {
    clarity -= 6;
    tips.push('Remove first-person wording ("I/my") and weak phrases like "responsible for" (+6 pts).');
  }
  if (/[★☆■◆●]{3,}/.test(text)) {
    clarity -= 4;
    tips.push("Avoid decorative symbols that break ATS parsing (+4 pts).");
  }

  const total = contact + sections + skillsPts + impact + lengthPts + clarity;

  return {
    total: Math.max(0, Math.min(100, total)),
    wordCount: words,
    detectedSkills: detected,
    breakdown: [
      { label: "Contact Details", score: contact, max: 15 },
      { label: "Standard Sections", score: sections, max: 25 },
      { label: "Skills Breadth", score: skillsPts, max: 15 },
      { label: "Impact & Results", score: impact, max: 20 },
      { label: "Ideal Length", score: lengthPts, max: 10 },
      { label: "ATS Clarity", score: clarity, max: 15 },
    ],
    tips,
  };
}

/** Band label for the total score. */
export function atsBand(total: number): { label: string; variant: "success" | "warning" | "destructive" } {
  if (total >= 85) return { label: "Excellent", variant: "success" };
  if (total >= 70) return { label: "Good", variant: "warning" };
  return { label: "Needs work", variant: "destructive" };
}