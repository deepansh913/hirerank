// Report diagram generator — hand-drawn SVG (academic print style: white
// background, dark strokes, restrained copper accents) rasterized to PNG.
// Every diagram reflects the ACTUAL HireRank implementation.
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = "project_report/Project_Report_Assets";
mkdirSync(OUT, { recursive: true });

const INK = "#1f2933";       // near-black strokes
const MUTED = "#6b7280";     // secondary text
const COPPER = "#b77b54";    // accent (matches product palette)
const SAGE = "#858c70";
const PAPER = "#ffffff";
const FILL = "#f4f2ed";      // paper fill for boxes
const BLUE = "#3b5bdb";

let uid = 0;

function box({ x, y, w, h, label, sub, fill = FILL, stroke = INK, dashed = false, fontSize = 13, radius = 6, sw = 1.4 }) {
  const lines = label.split("\n");
  const subLines = sub ? sub.split("\n") : [];
  const lineH = fontSize + 3;
  const totalH = lines.length * lineH + (sub ? subLines.length * (fontSize - 2) : 0);
  const startY = y + h / 2 - totalH / 2 + fontSize;
  let text = "";
  lines.forEach((l, i) => {
    text += `<text x="${x + w / 2}" y="${startY + i * lineH}" text-anchor="middle" font-family="Georgia,serif" font-size="${fontSize}" fill="${INK}">${esc(l)}</text>`;
  });
  subLines.forEach((l, i) => {
    text += `<text x="${x + w / 2}" y="${startY + lines.length * lineH + i * (fontSize - 2)}" text-anchor="middle" font-family="Georgia,serif" font-size="${fontSize - 3}" fill="${MUTED}">${esc(l)}</text>`;
  });
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dashed ? 'stroke-dasharray="5 3"' : ""}/>${text}`;
}

const CH_AMP = String.fromCharCode(38);
const ENT_AMP = CH_AMP + "amp;";
const ENT_LT = CH_AMP + "lt;";
const ENT_GT = CH_AMP + "gt;";
function esc(s) {
  return String(s)
    .split(CH_AMP).join(ENT_AMP)
    .split("<").join(ENT_LT)
    .split(">").join(ENT_GT);
}

function arrow(x1, y1, x2, y2, { label, dashed = false, both = false, color = INK, curve = 0, labelOffset = 0, sw = 1.3 } = {}) {
  const mx = (x1 + x2) / 2 + curve;
  const my = (y1 + y2) / 2;
  const d = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
  const marker = `url(#ah${uid})`;
  const markerStart = both ? `url(#ahs${uid})` : "";
  let text = "";
  if (label) {
    const lx = (x1 + x2) / 2 + curve * 0.5;
    const ly = (y1 + y2) / 2 + labelOffset;
    text = `<text x="${lx}" y="${ly}" text-anchor="middle" font-family="Georgia,serif" font-size="10.5" fill="${MUTED}">${esc(label)}</text>`;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" ${dashed ? 'stroke-dasharray="5 3"' : ""} marker-end="${marker}" ${markerStart ? `marker-start="${markerStart}"` : ""}/>${text}`;
}

function defs() {
  return `<defs>
  <marker id="ah${uid}" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto">
    <path d="M0,0 L9,4.5 L0,9 z" fill="${INK}"/>
  </marker>
  <marker id="ahs${uid}" markerWidth="9" markerHeight="9" refX="1" refY="4.5" orient="auto">
    <path d="M9,0 L0,4.5 L9,9 z" fill="${INK}"/>
  </marker>
</defs>`;
}

function svg(w, h, body) {
  uid++;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Georgia,serif">${defs()}${body}</svg>`;
}

function actor(x, y, label) {
  return `<g>
  <circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${INK}" stroke-width="1.4"/>
  <line x1="${x}" y1="${y + 9}" x2="${x}" y2="${y + 30}" stroke="${INK}" stroke-width="1.4"/>
  <line x1="${x - 12}" y1="${y + 17}" x2="${x + 12}" y2="${y + 17}" stroke="${INK}" stroke-width="1.4"/>
  <line x1="${x}" y1="${y + 30}" x2="${x - 11}" y2="${y + 46}" stroke="${INK}" stroke-width="1.4"/>
  <line x1="${x}" y1="${y + 30}" x2="${x + 11}" y2="${y + 46}" stroke="${INK}" stroke-width="1.4"/>
  <text x="${x}" y="${y + 62}" text-anchor="middle" font-family="Georgia,serif" font-size="11.5" fill="${INK}">${esc(label)}</text>
</g>`;
}

function title(t, w) {
  return `<text x="${w / 2}" y="26" text-anchor="middle" font-family="Georgia,serif" font-size="14" font-weight="bold" fill="${INK}">${esc(t)}</text>`;
}

async function render(name, w, h, body, t) {
  const s = svg(w, h, (t ? title(t, w) : "") + body);
  const file = `${OUT}/${name}.svg`;
  writeFileSync(file, s);
  await sharp(Buffer.from(s)).png({ density: 160 }).toFile(`${OUT}/${name}.png`);
  console.log("rendered", name);
}

// ── Figure 1: System Architecture ───────────────────────────────────────
await render("fig1-system-architecture", 900, 560, `
${box({ x: 40, y: 60, w: 150, h: 60, label: "Candidate", sub: "Browser (React 19)", fill: "#eef2ff", stroke: BLUE })}
${box({ x: 40, y: 170, w: 150, h: 60, label: "Recruiter (HR)", sub: "Browser (React 19)", fill: "#eef2ff", stroke: BLUE })}
${box({ x: 260, y: 105, w: 180, h: 80, label: "Next.js App Router", sub: "RSC pages · server actions\nmiddleware (edge, jose)", fill: PAPER, sw: 1.8 })}
${box({ x: 500, y: 60, w: 170, h: 56, label: "Service layer", sub: "ranking · roadmap · assistant\nats · portfolio · ai-tools", fill: FILL })}
${box({ x: 500, y: 140, w: 170, h: 56, label: "Prisma ORM 6", sub: "typed data access", fill: FILL })}
${box({ x: 500, y: 220, w: 170, h: 56, label: "SQLite (dev)", sub: "PostgreSQL (prod)", fill: FILL })}
${box({ x: 720, y: 60, w: 140, h: 56, label: "Ollama", sub: "local LLM (optional)", fill: "#fdf6ef", stroke: COPPER })}
${box({ x: 720, y: 140, w: 140, h: 56, label: "Google Gemini", sub: "hosted LLM (optional)", fill: "#fdf6ef", stroke: COPPER })}
${box({ x: 720, y: 220, w: 140, h: 56, label: "GitHub API", sub: "repo verification", fill: "#fdf6ef", stroke: COPPER })}
${arrow(190, 90, 260, 120, { label: "HTTPS" })}
${arrow(190, 200, 260, 165, { label: "HTTPS" })}
${arrow(440, 145, 500, 88, {})}
${arrow(440, 145, 500, 168, {})}
${arrow(585, 116, 585, 140, {})}
${arrow(585, 196, 585, 220, {})}
${arrow(670, 88, 720, 88, { label: "generate" })}
${arrow(670, 168, 720, 168, { label: "generate" })}
${arrow(670, 248, 720, 248, { label: "fetch" })}
${box({ x: 260, y: 380, w: 580, h: 130, label: "Cross-cutting concerns", sub: "Zod validation · rate limiting (IP / user / daily)\nJWT sessions (jose) · RBAC guards · audit log · CSV sanitisation", fill: "#fafafa", dashed: true })}
${arrow(550, 380, 550, 300, { dashed: true, both: true })}
`, "Figure 4.1  HireRank system architecture");

// ── Figure 2: Use Case Diagram ──────────────────────────────────────────
await render("fig2-use-case", 900, 520, `
${actor(70, 90, "Candidate")}
${actor(70, 300, "Recruiter")}
${box({ x: 250, y: 60, w: 200, h: 46, label: "Register / sign in", fontSize: 12 })}
${box({ x: 250, y: 120, w: 200, h: 46, label: "Upload & parse resume", fontSize: 12 })}
${box({ x: 250, y: 180, w: 200, h: 46, label: "Build resume (Resume Maker)", fontSize: 12 })}
${box({ x: 250, y: 240, w: 200, h: 46, label: "Run 100-point ATS audit", fontSize: 12 })}
${box({ x: 250, y: 300, w: 200, h: 46, label: "Browse jobs & apply", fontSize: 12 })}
${box({ x: 250, y: 360, w: 200, h: 46, label: "Generate career roadmap", fontSize: 12 })}
${box({ x: 250, y: 420, w: 200, h: 46, label: "Chat with Career Copilot", fontSize: 12 })}
${box({ x: 540, y: 60, w: 220, h: 46, label: "Manage company & jobs", fontSize: 12 })}
${box({ x: 540, y: 120, w: 220, h: 46, label: "Review ranked applicants", fontSize: 12 })}
${box({ x: 540, y: 180, w: 220, h: 46, label: "Compare candidates", fontSize: 12 })}
${box({ x: 540, y: 240, w: 220, h: 46, label: "Move through pipeline", fontSize: 12 })}
${box({ x: 540, y: 300, w: 220, h: 46, label: "Schedule interview", fontSize: 12 })}
${box({ x: 540, y: 360, w: 220, h: 46, label: "Generate AI interview questions", fontSize: 12 })}
${box({ x: 540, y: 420, w: 220, h: 46, label: "Draft candidate email", fontSize: 12 })}
${box({ x: 395, y: 470, w: 130, h: 40, label: "AI provider", sub: "(optional)", fontSize: 12, fill: "#fdf6ef", stroke: COPPER })}
${arrow(120, 100, 250, 83, {})}
${arrow(120, 110, 250, 143, {})}
${arrow(120, 120, 250, 203, {})}
${arrow(120, 130, 250, 263, {})}
${arrow(120, 140, 250, 323, {})}
${arrow(120, 150, 250, 383, {})}
${arrow(120, 160, 250, 443, {})}
${arrow(120, 310, 540, 83, {})}
${arrow(120, 320, 540, 143, {})}
${arrow(120, 330, 540, 203, {})}
${arrow(120, 340, 540, 263, {})}
${arrow(120, 350, 540, 323, {})}
${arrow(120, 360, 540, 383, {})}
${arrow(120, 370, 540, 443, {})}
${arrow(350, 443, 430, 470, { dashed: true, label: "uses" })}
${arrow(650, 383, 480, 470, { dashed: true, label: "uses" })}
`, "Figure 4.2  Use case diagram");

// ── Figure 3: DFD Level 0 ───────────────────────────────────────────────
await render("fig3-dfd-level0", 820, 340, `
${box({ x: 40, y: 130, w: 130, h: 56, label: "Candidate", fill: "#eef2ff", stroke: BLUE })}
${box({ x: 330, y: 120, w: 160, h: 76, label: "HireRank", sub: "Process 0", fill: PAPER, sw: 1.8, fontSize: 14 })}
${box({ x: 650, y: 60, w: 130, h: 56, label: "Database", sub: "SQLite / PostgreSQL", fill: FILL })}
${box({ x: 650, y: 150, w: 130, h: 56, label: "AI provider", sub: "Ollama / Gemini", fill: "#fdf6ef", stroke: COPPER })}
${box({ x: 650, y: 240, w: 130, h: 56, label: "GitHub API", fill: "#fdf6ef", stroke: COPPER })}
${box({ x: 40, y: 250, w: 130, h: 56, label: "Recruiter", fill: "#eef2ff", stroke: BLUE })}
${arrow(170, 145, 330, 145, { label: "resume, job, query" })}
${arrow(330, 170, 170, 170, { label: "scores, roadmaps, replies", labelOffset: 14 })}
${arrow(490, 145, 650, 88, { label: "read/write" })}
${arrow(490, 160, 650, 178, { label: "prompt / reply" })}
${arrow(490, 175, 650, 268, { label: "repo fetch" })}
${arrow(170, 275, 330, 190, { label: "job, decision" })}
${arrow(330, 195, 170, 290, { label: "ranked applicants", labelOffset: 14 })}
`, "Figure 4.3  Data flow diagram (Level 0)");

// ── Figure 4: DFD Level 1 ───────────────────────────────────────────────
await render("fig4-dfd-level1", 900, 480, `
${box({ x: 30, y: 60, w: 110, h: 46, label: "Candidate", fill: "#eef2ff", stroke: BLUE, fontSize: 12 })}
${box({ x: 30, y: 380, w: 110, h: 46, label: "Recruiter", fill: "#eef2ff", stroke: BLUE, fontSize: 12 })}
${box({ x: 200, y: 50, w: 150, h: 52, label: "1.0 Authenticate", sub: "register / login / JWT", fontSize: 12 })}
${box({ x: 200, y: 130, w: 150, h: 52, label: "2.0 Parse resume", sub: "extract + structure", fontSize: 12 })}
${box({ x: 200, y: 210, w: 150, h: 52, label: "3.0 Rank resume", sub: "rule-based engine", fontSize: 12 })}
${box({ x: 200, y: 290, w: 150, h: 52, label: "4.0 Generate roadmap", sub: "gap analysis + catalog", fontSize: 12 })}
${box({ x: 420, y: 50, w: 150, h: 52, label: "5.0 ATS audit", sub: "100-point scoring", fontSize: 12 })}
${box({ x: 420, y: 130, w: 150, h: 52, label: "6.0 Copilot turn", sub: "context + provider", fontSize: 12 })}
${box({ x: 420, y: 210, w: 150, h: 52, label: "7.0 Manage jobs", sub: "CRUD + publish", fontSize: 12 })}
${box({ x: 420, y: 290, w: 150, h: 52, label: "8.0 Pipeline & AI tools", sub: "status, questions, email", fontSize: 12 })}
${box({ x: 650, y: 130, w: 120, h: 52, label: "Database", fontSize: 12, fill: FILL })}
${box({ x: 650, y: 210, w: 120, h: 52, label: "AI provider", fontSize: 12, fill: "#fdf6ef", stroke: COPPER })}
${arrow(140, 83, 200, 76, {})}
${arrow(275, 102, 275, 130, {})}
${arrow(275, 182, 275, 210, {})}
${arrow(275, 262, 275, 290, {})}
${arrow(350, 76, 420, 76, {})}
${arrow(350, 156, 420, 156, {})}
${arrow(350, 236, 420, 236, {})}
${arrow(350, 316, 420, 316, {})}
${arrow(570, 76, 650, 140, { label: "store" })}
${arrow(570, 156, 650, 156, { label: "store" })}
${arrow(570, 236, 650, 220, { label: "store" })}
${arrow(570, 316, 650, 250, { label: "store" })}
${arrow(495, 156, 495, 210, { label: "prompt", labelOffset: 12 })}
${arrow(140, 403, 200, 316, {})}
${arrow(140, 390, 200, 236, {})}
${arrow(570, 316, 800, 316, {})}
${arrow(800, 316, 800, 60, {})}
${arrow(800, 60, 570, 76, { label: "ranked list", labelOffset: 10 })}
`, "Figure 4.4  Data flow diagram (Level 1)");

// ── Figure 5: Activity Diagram (apply + roadmap) ────────────────────────
await render("fig5-activity", 760, 560, `
${box({ x: 300, y: 40, w: 160, h: 44, label: "Start", fill: "#eef2ff", stroke: BLUE, fontSize: 12 })}
${box({ x: 290, y: 105, w: 180, h: 44, label: "Candidate signs in", fontSize: 12 })}
${box({ x: 270, y: 170, w: 220, h: 44, label: "Upload resume (PDF/DOCX)", fontSize: 12 })}
${box({ x: 280, y: 235, w: 200, h: 44, label: "Extract & parse text", fontSize: 12 })}
${box({ x: 260, y: 300, w: 240, h: 44, label: "Browse published jobs", fontSize: 12 })}
${box({ x: 250, y: 365, w: 260, h: 44, label: "View readiness: score + gaps", fontSize: 12 })}
${box({ x: 285, y: 430, w: 190, h: 44, label: "Apply now", fill: "#eef7ee", stroke: SAGE, fontSize: 12 })}
${box({ x: 285, y: 495, w: 190, h: 44, label: "Prepare for this job", fill: "#fdf6ef", stroke: COPPER, fontSize: 12 })}
${box({ x: 560, y: 430, w: 170, h: 44, label: "Roadmap generated", fill: "#fdf6ef", stroke: COPPER, fontSize: 12 })}
${box({ x: 560, y: 495, w: 170, h: 44, label: "Track task progress", fill: "#fdf6ef", stroke: COPPER, fontSize: 12 })}
${arrow(380, 84, 380, 105, {})}
${arrow(380, 149, 380, 170, {})}
${arrow(380, 214, 380, 235, {})}
${arrow(380, 279, 380, 300, {})}
${arrow(380, 344, 380, 365, {})}
${arrow(380, 409, 380, 430, {})}
${arrow(380, 409, 380, 495, { label: "optional", labelOffset: -30 })}
${arrow(475, 517, 560, 470, { label: "yes", labelOffset: -8 })}
${arrow(645, 474, 645, 495, {})}
`, "Figure 4.5  Activity diagram — apply and prepare flows");

// ── Figure 6: Sequence Diagram (scored application) ──────────────────────
await render("fig6-sequence", 900, 500, `
${actor(90, 70, "Candidate")}
${actor(250, 70, "Next.js UI")}
${actor(420, 70, "Service")}
${actor(590, 70, "Database")}
${actor(760, 70, "Provider")}
${box({ x: 40, y: 150, w: 810, h: 300, label: "", fill: "#fafafa", dashed: true, sw: 0.8 })}
<line x1="90" y1="150" x2="90" y2="450" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 4"/>
<line x1="250" y1="150" x2="250" y2="450" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 4"/>
<line x1="420" y1="150" x2="420" y2="450" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 4"/>
<line x1="590" y1="150" x2="590" y2="450" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 4"/>
<line x1="760" y1="150" x2="760" y2="450" stroke="${MUTED}" stroke-width="1" stroke-dasharray="4 4"/>
<text x="90" y="168" text-anchor="middle" font-size="10" fill="${MUTED}">1. submit(jobId, resumeId)</text>
<text x="250" y="190" text-anchor="middle" font-size="10" fill="${MUTED}">2. submitApplication()</text>
<text x="420" y="212" text-anchor="middle" font-size="10" fill="${MUTED}">3. create application</text>
<text x="590" y="234" text-anchor="middle" font-size="10" fill="${MUTED}">4. rankResume(text, job)</text>
<text x="420" y="256" text-anchor="middle" font-size="10" fill="${MUTED}">5. score + evidence</text>
<text x="590" y="278" text-anchor="middle" font-size="10" fill="${MUTED}">6. persist score</text>
<text x="420" y="300" text-anchor="middle" font-size="10" fill="${MUTED}">7. notify candidate + HR</text>
<text x="760" y="322" text-anchor="middle" font-size="10" fill="${MUTED}">8. optional LLM blend</text>
<text x="420" y="344" text-anchor="middle" font-size="10" fill="${MUTED}">9. return breakdown</text>
<text x="250" y="366" text-anchor="middle" font-size="10" fill="${MUTED}">10. render result</text>
<text x="90" y="388" text-anchor="middle" font-size="10" fill="${MUTED}">11. view score</text>
${arrow(90, 158, 250, 178, {})}
${arrow(250, 198, 420, 220, {})}
${arrow(420, 240, 590, 258, {})}
${arrow(590, 276, 420, 294, {})}
${arrow(420, 312, 590, 330, {})}
${arrow(590, 348, 420, 366, {})}
${arrow(420, 384, 760, 402, { dashed: true })}
${arrow(760, 410, 420, 420, { dashed: true })}
`, "Figure 4.6  Sequence diagram — scored application submission");

// ── Figure 7: Class Diagram (core domain) ───────────────────────────────
await render("fig7-class", 900, 520, `
${box({ x: 60, y: 60, w: 190, h: 96, label: "User", sub: "- id: String\n- email: String\n- role: String\n+ candidateProfile", fontSize: 12 })}
${box({ x: 330, y: 60, w: 210, h: 96, label: "CandidateProfile", sub: "- id: String\n- skills: Json\n- experience: Json\n+ applications", fontSize: 12 })}
${box({ x: 620, y: 60, w: 200, h: 96, label: "Resume", sub: "- id: String\n- extractedText\n- parsedData: Json\n+ download()", fontSize: 12 })}
${box({ x: 60, y: 220, w: 190, h: 96, label: "Job", sub: "- title: String\n- requiredSkills\n- status: String\n+ publish()", fontSize: 12 })}
${box({ x: 330, y: 220, w: 210, h: 110, label: "Application", sub: "- status: String\n- appliedAt\n+ submit()\n+ changeStatus()", fontSize: 12 })}
${box({ x: 620, y: 220, w: 200, h: 110, label: "ApplicationScore", sub: "- overallScore: Float\n- breakdown: Json\n- evidence: Json", fontSize: 12 })}
${box({ x: 60, y: 390, w: 190, h: 96, label: "CareerRoadmap", sub: "- version: Int\n- gapAnalysis: Json\n+ regenerate()", fontSize: 12 })}
${box({ x: 330, y: 390, w: 210, h: 96, label: "RoadmapPhase", sub: "- order: Int\n- title: String\n+ tasks", fontSize: 12 })}
${box({ x: 620, y: 390, w: 200, h: 96, label: "ChatConversation", sub: "- mode: String\n- title: String\n+ messages", fontSize: 12 })}
${arrow(155, 156, 400, 220, { both: true, label: "1 — 1" })}
${arrow(250, 108, 330, 108, { both: true, label: "1 — 1" })}
${arrow(540, 108, 620, 108, { both: true, label: "1 — n" })}
${arrow(155, 220, 155, 190, { dashed: true })}
${arrow(435, 156, 435, 220, { both: true, label: "n — 1" })}
${arrow(540, 275, 620, 275, { both: true, label: "1 — 1" })}
${arrow(435, 330, 435, 390, { dashed: true })}
${arrow(155, 316, 155, 390, { dashed: true })}
${arrow(540, 330, 540, 390, { dashed: true })}
`, "Figure 4.7  Class diagram — core domain model");

// ── Figure 8: ER Diagram ────────────────────────────────────────────────
await render("fig8-er", 900, 470, `
${box({ x: 40, y: 60, w: 170, h: 60, label: "USER", sub: "PK id · email · role", fontSize: 12 })}
${box({ x: 300, y: 60, w: 200, h: 60, label: "CANDIDATE_PROFILE", sub: "PK id · FK user_id · skills", fontSize: 12 })}
${box({ x: 590, y: 60, w: 170, h: 60, label: "RESUME", sub: "PK id · FK candidate_id", fontSize: 12 })}
${box({ x: 40, y: 190, w: 170, h: 60, label: "JOB", sub: "PK id · FK company_id", fontSize: 12 })}
${box({ x: 300, y: 190, w: 200, h: 60, label: "APPLICATION", sub: "PK id · FK job_id · FK candidate_id\nUNIQUE(job_id, candidate_id)", fontSize: 12 })}
${box({ x: 590, y: 190, w: 170, h: 60, label: "APPLICATION_SCORE", sub: "PK id · FK application_id", fontSize: 12 })}
${box({ x: 40, y: 320, w: 170, h: 60, label: "CAREER_ROADMAP", sub: "PK id · FK candidate_id · series_id", fontSize: 12 })}
${box({ x: 300, y: 320, w: 200, h: 60, label: "ROADMAP_PHASE", sub: "PK id · FK roadmap_id", fontSize: 12 })}
${box({ x: 590, y: 320, w: 170, h: 60, label: "ROADMAP_TASK", sub: "PK id · FK phase_id · key", fontSize: 12 })}
${box({ x: 40, y: 400, w: 170, h: 50, label: "CHAT_CONVERSATION", sub: "PK id · FK candidate_id", fontSize: 12 })}
${box({ x: 300, y: 400, w: 200, h: 50, label: "CHAT_MESSAGE", sub: "PK id · FK conversation_id", fontSize: 12 })}
${box({ x: 590, y: 400, w: 170, h: 50, label: "AI_USAGE_LOG", sub: "PK id · FK candidate_id", fontSize: 12 })}
${arrow(210, 90, 300, 90, { label: "1:1", labelOffset: -6 })}
${arrow(500, 90, 590, 90, { label: "1:n", labelOffset: -6 })}
${arrow(400, 120, 400, 190, { label: "1:n", labelOffset: -4 })}
${arrow(210, 220, 300, 220, { label: "1:n", labelOffset: -6 })}
${arrow(500, 220, 590, 220, { label: "1:1", labelOffset: -6 })}
${arrow(125, 120, 125, 190, { dashed: true })}
${arrow(125, 250, 125, 320, { dashed: true })}
${arrow(400, 250, 400, 320, { dashed: true })}
${arrow(210, 350, 300, 350, { label: "1:n", labelOffset: -6 })}
${arrow(500, 350, 590, 350, { label: "1:n", labelOffset: -6 })}
${arrow(125, 380, 125, 400, { dashed: true })}
${arrow(400, 380, 400, 400, { label: "1:n", labelOffset: -4 })}
${arrow(675, 380, 675, 400, { dashed: true })}
`, "Figure 4.8  Entity–relationship diagram (core tables)");

console.log("all diagrams rendered");