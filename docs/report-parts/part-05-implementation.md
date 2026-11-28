<div class="page-break"></div>

# 6. Implementation

## 6.1 Technology Stack

| Layer | Technology | Why it was chosen |
|---|---|---|
| Framework | **Next.js 15.1.12** (App Router) | Server-rendered pages + API routes in one codebase; file-based routing; middleware for auth guards. (15.1.12 specifically patches CVE-2025-66478.) |
| UI | **React 19**, **TypeScript 5.7** | Component model + compile-time type safety catch bugs early. |
| Styling | **Tailwind CSS 3.4** + shadcn-style components | Fast, consistent, utility-first styling; small reusable component kit. |
| Forms | **react-hook-form** + **Zod** resolvers | Validated forms with great UX; one schema shared by client and server. |
| Database | **Prisma 6.2** — SQLite locally, PostgreSQL on Vercel | One schema, two providers; typed queries; migrations. |
| Auth | **jose** (JWT HS256) + **bcryptjs** | Signed httpOnly session cookie; industry-standard password hashing. |
| Resume parsing | **pdfjs-dist** (PDF), **mammoth** (DOCX) | Extract raw text in the browser/server without native deps. |
| Charts | **recharts** | Simple React charts for HR analytics. |
| Feedback/icons | **sonner** (toasts), **lucide-react** (icons) | Polished micro-interactions. |
| Testing | **vitest** | Fast unit + integration tests in the same TS codebase. |
| Optional AI | **Ollama** (local LLM) | Plug-in alternative scoring provider; app never depends on it. |

## 6.2 Project Structure

```
hirerank/
├── prisma/
│   ├── schema.prisma            # SQLite schema (local dev) — 14 models
│   ├── schema.postgres.prisma   # same models for PostgreSQL (Vercel)
│   └── seed.ts                  # demo data: 2 companies, 2 HR, 2 candidates, 5 jobs, 4 scored applications
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── (public)/            # landing, about, privacy, terms
│   │   ├── auth/                # 4 login/register pages
│   │   ├── candidate/           # 10 candidate pages + layout
│   │   ├── hr/                  # 13 HR pages + layout
│   │   └── api/                 # 11 REST routes (auth, resumes, exports, health)
│   ├── actions/                 # server actions: account, candidate, hr, notifications
│   ├── components/              # 32 reusable components (ui/, forms/, layout/, candidate/, hr/, resumes/…)
│   ├── lib/                     # auth (session/password/guards), validation (Zod), security (rate-limit, csv),
│   │                            # storage/files, db/prisma, env, types, utils
│   ├── services/                # business logic: auth, jobs+recommendations, applications,
│   │                            # ranking/engine + skills + providers/ollama, resume extract+parse,
│   │                            # analytics, notifications, audit
│   └── middleware.ts            # JWT verification + role-based route guard
├── tests/                       # 8 files: unit (ranking, skills, schemas, csv, files) + integration (auth, applications, resume pipeline, health)
├── docs/                        # this report (+ report-parts/, PROJECT-REPORT.md/.html)
├── scripts/                     # load-env, test-pdf-extract helpers
├── .env.example                 # template for environment variables
└── README.md                    # setup, architecture, API, security, Vercel deploy guide
```

## 6.3 Module-by-Module Explanation

### 6.3.1 Authentication (`src/lib/auth/*`, `src/services/auth/service.ts`, `src/app/api/auth/*`)

- **Register:** the form's Zod schema checks name/email/password strength → `hashPassword()` (bcryptjs, salt rounds 10) → create `User` with role → audit log entry.
- **Login:** find user by email → `bcrypt.compare` → sign a JWT with `jose` (HS256, secret from `SESSION_SECRET`) containing `{ sub, role }` → set cookie `hirerank_session`, **httpOnly**, `SameSite=Lax`, `Secure` in production, 7-day expiry.
- **Guard:** `src/middleware.ts` runs on every request; it verifies the JWT with `jwtVerify`, then checks the path prefix: `/candidate/*` needs role CANDIDATE, `/hr/*` needs HR. No session → 307 redirect to the role's login with `?next=`; wrong role → redirect to their own area. API routes do the same check in code and return 401/403.
- **Rate limiting:** `src/lib/security/rate-limit.ts` is a token-bucket limiter keyed by IP; auth routes allow 10 requests/minute — the 11th gets HTTP 429 (verified in smoke tests).

### 6.3.2 Jobs & recommendations (`src/services/jobs/*`)

HR creates jobs through a validated form (Zod). Jobs have status DRAFT → PUBLISHED → CLOSED. Candidates only ever see PUBLISHED jobs. The job list supports keyword search across title/description/skills plus filters (type, workplace, level, location, salary) and shows a live match % computed with the same ranking engine used at apply-time (profile-based, lightweight).

### 6.3.3 Applications & pipeline (`src/services/applications/service.ts`, `src/actions/*`)

Applying creates an `Application` (unique per job+candidate), runs the scoring engine, stores an `ApplicationScore`, and notifies the company's HR users. Status changes are validated against the allowed transitions, written to `ApplicationStatusHistory`, and audited. Withdrawal is allowed until INTERVIEW and is terminal.

### 6.3.4 Notifications & audit (`src/services/notifications`, `src/services/audit.ts`)

A `Notification` row is created for relevant events (new application, status change, new job). The bell in the shell shows unread count. `AuditLog` records actor + action + entity for security review.

### 6.3.5 Analytics & exports (`src/services/analytics/service.ts`, export routes)

HR analytics aggregate applications by status/score over time (rendered with recharts). All CSV exports go through `src/lib/security/csv.ts`, which escapes cells starting with `= + - @` so a malicious resume name can't inject formulas into Excel (CSV injection).

## 6.4 The Ranking Engine — Deep Dive

**File:** `src/services/ranking/engine.ts` (+ `skills.ts`, optional `providers/ollama.ts`)

### 6.4.1 Methodology (`rule-based-v1`)

The engine computes **five weighted components** that always sum to a 0–100 overall score:

| Component | Weight | What it measures |
|---|---|---|
| Required skills | **40** | Share of the job's required skills found in the resume (normalized via a skill dictionary, so "React.js" = "React") |
| Preferred skills | **20** | Share of preferred (nice-to-have) skills found |
| Role relevance | **20** | Keyword overlap between resume text and the job title/description/requirements, minus stop-words, boosted by action verbs ("built", "designed", "led"…) |
| Experience | **15** | Years of experience vs. the job's minimum, plus experience-level fit |
| Projects | **5** | Number/quality of project entries as evidence of applied skills |

```ts
// src/lib/types.ts — the weights (must sum to 100, enforced at runtime)
export const DEFAULT_WEIGHTS: ScoringWeights = {
  requiredSkills: 40,
  preferredSkills: 20,
  experience: 15,
  roleRelevance: 20,
  projects: 5,
};
export const METHODOLOGY_VERSION = "rule-based-v1";
```

Weights are configurable via the `RANKING_WEIGHTS` env var (JSON); `validateWeights()` rejects anything negative or not summing to exactly 100 — so a misconfiguration fails loudly instead of silently skewing results.

### 6.4.2 Explainability — every point has evidence

For each matched skill the engine stores the **exact resume line** that proves it:

```ts
// simplified from engine.ts
export interface EvidenceItem {
  component: string;      // which of the 5 components
  detail: string;         // e.g. "matched skill: TypeScript"
  snippet: string;        // the resume line that proves it
}
```

The HR and candidate UIs render the breakdown as bars plus the matched/missing skill lists plus these snippets — the score is never a black box.

### 6.4.3 Fairness by design

The engine's input is **only**: resume text + parsed structured data + job fields. The code contains an explicit contract (comment at the top of `engine.ts`):

> "Fairness by design: the engine only ever looks at skills, experience, role-relevant keywords and project evidence extracted from the resume text. It never scores on name, photo, age, gender, nationality, or any other personal characteristic. Scores are decision-support indicators, not hiring decisions."

### 6.4.4 Confidence & determinism

- The result is **deterministic**: same resume + same job → same score (no randomness), which makes it testable and auditable.
- `confidence` is HIGH / MEDIUM / LOW depending on how much of the resume could be parsed (e.g. LOW if parsing failed and only raw text was used).
- Optional `providers/ollama.ts` can swap in a local LLM for a second opinion (method = "ollama"), but the default path needs **no network at all**.

### 6.4.5 Scoring flow (code-level)

```ts
// src/services/ranking/engine.ts (simplified)
export function rankResume(input: RankInput): RankingResult {
  const weights = { ...getWeights(), ...(input.weights ?? {}) };
  validateWeights(weights);                       // must sum to 100
  const breakdown = {
    requiredSkills: scoreSkills(input, "required"),   // 0..40
    preferredSkills: scoreSkills(input, "preferred"), // 0..20
    roleRelevance: scoreKeywords(input),               // 0..20
    experience: scoreExperience(input),                // 0..15
    projects: scoreProjects(input),                    // 0..5
  };
  const overall = clamp(sum(breakdown), 0, 100);
  return { overallScore: overall, breakdown, matchedSkills,
           missingSkills, evidence, confidence, method: "rule-based",
           methodologyVersion: METHODOLOGY_VERSION };
}
```

## 6.5 Resume Upload & Parsing Pipeline

**Files:** `src/app/api/resumes/upload/route.ts`, `src/lib/storage/files.ts`, `src/services/resume/extraction/extract.ts`, `src/services/resume/parsing/parse.ts`

1. **Upload** — multipart form → route checks session (candidate only) → size ≤ 5 MB → **magic bytes** verify it is really a PDF (`%PDF`) or DOCX (ZIP `PK`) → stored under a **random filename** in `RESUME_STORAGE_DIR` (the original filename and path are never exposed publicly).
2. **Extract** — `pdfjs-dist` reads PDF text; `mammoth` converts DOCX to text.
3. **Parse** — a fault-tolerant heuristic parser extracts email, phone, links, skills (against `SKILL_DICTIONARY` in `skills.ts`), experience, education, projects. Anything it cannot determine goes into `unknownFields` — **the parser never invents data**, and the candidate can manually correct the parsed result in the UI.
4. **Store** — `Resume` row: `parsingStatus` PENDING → COMPLETED (with `parsedData` JSON + `extractedText`) or FAILED (with `parsingError`).
5. **Use** — the default resume is attached to applications and feeds the ranking engine; HR can view the parsed resume and the evidence snippets.

---
