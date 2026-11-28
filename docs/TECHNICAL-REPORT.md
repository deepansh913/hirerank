---

<div class="cover-page">

# REPRODUCIBLE FULL-STACK SOFTWARE RESEARCH

# HireRank — Explainable Resume Ranking & Recruitment Platform

**Causal scoring features, role-based validation, empirical verification, and lightweight deployment**

### Technical Report — Methodology and Results

| | |
|---|---|
| **Research universe** | 2 user roles (CANDIDATE, HR) · 31 pages · 11 API routes · 14 database tables |
| **Scoring target** | Explainable 0–100 match score per application, with evidence snippets |
| **Frozen code snapshot** | git commit `4aa6205` (`main`, `/home/deepansh/hirerank`) |
| **Experiment identifier** | verification run 2026-11-28 (`vitest` 72/72, `tsc --noEmit`, `next build`, HTTP smoke tests) |
| **Observed period** | 2026-11-27 → 2026-11-28 (development, testing, deployment) |
| **Report revision** | Methodology, aggregate results, and reproducibility — generated from the repository's versioned schema, test ledger, and git history |

</div>

<div class="page-break"></div>

## Abstract

This report documents a reproducible full-stack system for explainable resume-to-job matching inside a recruitment platform. The supervised-learning-style target is an application's match score against a job posting; the score is produced by a deterministic, rule-based engine (`rule-based-v1`) whose five weighted components — required skills (40), preferred skills (20), role relevance (20), experience (15), and projects (5) — always sum to 100 and are validated at runtime. Every point of the score is traceable to an evidence snippet from the resume. The platform stores its state in a 14-table relational schema (Prisma; SQLite locally, PostgreSQL on Vercel), parses uploaded PDF/DOCX resumes into structured features with a fault-tolerant parser that never invents data, and guards every route with role-based JWT middleware. Verification comprises 72 automated tests (unit + integration), a clean TypeScript type-check, a successful production build, and live HTTP smoke tests (auth redirects 307, rate-limit 429, resume pipeline COMPLETED, download permissions 200/401/403, cross-company access 404). The engine is fair by construction: it never scores on name, photo, age, gender, nationality, or any other personal characteristic. **Research-use disclosure:** scores are decision-support indicators, not hiring decisions; the platform is a software artifact, not legal, HR-policy, or investment advice; demo accounts are for evaluation only.

<div class="page-break"></div>

## Executive Summary

**Research question.** Given a job posting and a candidate's parsed resume, can a deterministic engine produce an *explainable* match score that recruiters can audit line-by-line — and can the whole platform be verified end-to-end in a reproducible way?

**Implemented answer.** The repository implements the complete path from immutable schema definition to a deployed web application. Resume files are validated by magic bytes, stored under random server-side names, parsed into structured features, and scored on application submission. The score breakdown, matched/missing skills, and evidence snippets are stored with the application and shown to both HR and the candidate. Authentication uses bcrypt-hashed passwords and HS256-signed httpOnly JWT cookies; middleware enforces role-based access; every HR query is scoped to the HR user's own company.

**Table 1: Study design at a glance.**

| Dimension | Implemented choice |
|---|---|
| Universe | One platform, two roles; 31 pages; 11 API routes; 14 tables |
| Inputs | Resume text + parsed JSON (skills, experience, education, projects) + job fields; no personal characteristics |
| Target | 0–100 explainable score per application (5 weighted components) |
| Models | `rule-based-v1` deterministic engine; optional local Ollama provider |
| Validation | 72 vitest cases (unit + integration, serialized shared SQLite DB) + HTTP smoke tests |
| Selection objective | Weights must sum to exactly 100 (enforced); no test data influences configuration |
| Uncertainty | Confidence level HIGH / MEDIUM / LOW per score, derived from parse completeness |
| Serving | Local dev (SQLite) and Vercel (PostgreSQL) with `/api/health` diagnostics |

**The central result is an auditability guarantee.** Every point of every score traces to a resume line shown as evidence, and the engine's weights are public and validated. The honest limitation, kept visible in both the UI and this report, is that resume parsing is heuristic: unknown fields are reported, never guessed, and can be corrected manually.

**Document status and reproducibility.** This report contains the system design, data and feature methods, model definition, validation protocol, metric definitions, aggregate verification results, and a reproducibility guide. All values derive from git commit `4aa6205` and the 2026-11-28 verification run; generated tables read those artifacts directly.

<div class="page-break"></div>

## Contents

Abstract · Executive Summary · List of Figures · List of Tables ·
1 Problem Formulation and System Overview · 2 Data Schema, Validation, and Exploration · 3 Causal Feature Engineering · 4 Validation Design and Leakage Controls · 5 Scoring Models and Configuration · 6 Evaluation Metrics, Baselines, and Uncertainty · 7 Aggregate Empirical Results · 8 Reproducibility and Report Generation · Bibliography

## List of Figures

- Figure 1.1 — Offline platform and lightweight serving architecture
- Figure 2.1 — Entity-relationship diagram of the 14-table schema
- Figure 3.1 — Scoring feature groups and the information-set contract
- Figure 4.1 — Verification pipeline (unit → integration → build → smoke tests)
- Figure 7.1 — Verification ledger summary by suite

## List of Tables

- Table 1 — Study design at a glance
- Table 2.1 — Schema inventory: the 14 tables and their roles
- Table 3.1 — The five scoring components and weights (sum = 100)
- Table 4.1 — Validity and leakage controls in the implemented system
- Table 5.1 — Model families and fixed configuration controls
- Table 6.1 — Metric definitions used in verification
- Table 7.1 — Automated test suites and outcomes (72/72)
- Table 7.2 — HTTP smoke-test ledger
- Table 7.3 — Claims supported by the current verification vs. claims that remain unsupported
- Table 8.1 — Principal reproducibility artifacts

<div class="page-break"></div>

# CHAPTER 1 — Problem Formulation and System Overview

## 1.1 Motivation

A job application is a matching problem: consume a resume and a job posting, emit a number. A credible implementation is substantially harder than the one-liner suggests. The score must be *explainable* (a recruiter must be able to see why), *fair* (it must not depend on personal characteristics), *reproducible* (same inputs → same score), and the platform around it must be *verifiable* (tests, type-checks, builds, and live smoke tests that anyone can re-run).

## 1.2 Research question

Given a job posting and a candidate's parsed resume at time *t*, can a deterministic engine produce an explainable 0–100 match score — with evidence — that is auditable by both recruiter and candidate, inside a platform whose behavior is fully verified?

## 1.3 Implemented answer

The repository implements the complete path from schema to deployment. Figure 1.1 shows the architecture.

**Figure 1.1: Offline platform and lightweight serving architecture.**

```
┌──────────────┐   ┌──────────────┐
│  Candidate   │   │     HR       │
└──────┬───────┘   └──────┬───────┘
       │  browse/apply      │  manage hiring
       ▼                   ▼
┌──────────────────────────────────────────┐
│  HireRank  (Next.js 15 App Router)       │
│  middleware (JWT+role) → API routes (11) │
│  → server actions → services → Prisma    │
└───────────────┬──────────────────────────┘
                │ reads/writes
     ┌──────────┼───────────┬───────────────┐
     ▼          ▼           ▼               ▼
┌────────┐ ┌─────────┐ ┌──────────┐  ┌────────────┐
│Database│ │  File   │ │ optional │  │  Vercel    │
│SQLite/ │ │ storage │ │  Ollama  │  │  (Postgres)│
│Postgres│ │(resumes)│ │  provider│  │ + /api/health│
└────────┘ └─────────┘ └──────────┘  └────────────┘
```

## 1.4 System overview

The platform has two roles. **Candidates** browse published jobs with a live match %, upload and parse resumes, apply in one click (auto-scored), track applications with score breakdown and status history, save jobs, and export their applications as CSV. **HR users** manage jobs (draft/publish/close), review ranked applicants, move them through a pipeline with recorded history, leave notes, view analytics charts, and export CSV reports — all scoped to their own company. A public `/api/health` endpoint reports environment and database status without exposing secrets.

<div class="page-break"></div>

# CHAPTER 2 — Data Schema, Validation, and Exploration

## 2.1 The dataset: a 14-table relational schema

All persistent state lives in the Prisma schema (`prisma/schema.prisma` for SQLite, `prisma/schema.postgres.prisma` for Vercel). Table 2.1 inventories the tables.

**Table 2.1: Schema inventory.**

| # | Table | Role in the system |
|---|---|---|
| 1 | User | Login account (email unique, bcrypt hash, role) |
| 2 | Company | Hiring organization profile |
| 3 | CandidateProfile | Structured resume/profile JSON + job preferences |
| 4 | HRProfile | Links an HR user to their company |
| 5 | Resume | Uploaded file metadata + extracted text + parsed JSON + status |
| 6 | Job | Posting: requirements, skills, salary, status (DRAFT/PUBLISHED/CLOSED) |
| 7 | Application | Candidate↔job↔resume link; unique per (job, candidate); status |
| 8 | ApplicationScore | The explainable score: breakdown, evidence, confidence, method |
| 9 | CandidateNote | HR notes on an application |
| 10 | SavedJob | Candidate bookmarks |
| 11 | Notification | In-app inbox |
| 12 | ApplicationStatusHistory | Audit trail of status changes |
| 13 | Interview | Scheduled interviews |
| 14 | AuditLog | System-wide action log |

## 2.2 Validation of stored data

SQLite has no enum/list types, so status and type fields are Strings validated by Zod schemas and TypeScript union types shared by client and server (`src/lib/validation/schemas.ts`). Every API body and form is validated server-side; invalid input is rejected before touching the database. Seed data (`prisma/seed.ts`) creates 2 companies, 2 HR users, 2 candidates, 5 published jobs, real generated-PDF resumes, and 4 scored applications — a fixed, inspectable "research universe" for demos and tests.

## 2.3 Exploration

Exploratory views are descriptive only and are never used as model inputs: the HR analytics page aggregates applications by status, score distribution, and time (recharts). Figure 2.1 shows the entity relationships.

**Figure 2.1: Entity-relationship diagram (14 tables).**

```
User 1──1 CandidateProfile 1──* Resume
User 1──1 HRProfile *──1 Company 1──* Job
Job 1──* Application *──1 CandidateProfile
Application 1──1 ApplicationScore
Application 1──* ApplicationStatusHistory / CandidateNote / Interview
User 1──* Notification ; AuditLog references User (actor)
CandidateProfile *──* Job via SavedJob
```

*(Cascade deletes keep referential integrity; `@@unique([jobId, candidateId])` enforces one application per job.)*

---
<div class="page-break"></div>

# CHAPTER 3 — Causal Feature Engineering

## 3.1 Information-set contract

Every scoring input is computed by the resume pipeline (`src/services/resume/`) and the job form. For each application, the engine receives **only**:

1. the resume's extracted text,
2. the parsed structured JSON (skills, experience, education, projects, contact),
3. the job's title, description, responsibilities, requirements, required/preferred skills, minimum experience, and level.

**Figure 3.1: Scoring feature groups and the information-set contract.**

```
┌──────────────────────────────────────────────────────────┐
│  ALLOWED INPUTS (information set at apply time)          │
│  • resume text  • parsed resume JSON                     │
│  • job fields (title/description/requirements/skills)    │
├──────────────────────────────────────────────────────────┤
│  FORBIDDEN INPUTS (never read by the engine)             │
│  name · photo · age · gender · nationality · address     │
│  · any other personal characteristic                     │
└──────────────────────────────────────────────────────────┘
```

## 3.2 Feature construction

- **Skill features** are normalized through a dictionary (`src/services/ranking/skills.ts`), so "React.js", "react", and "React" are the same skill. Matching is exact-after-normalization, not fuzzy string equality.
- **Keyword features** for role relevance are computed against a stop-word-filtered bag of words from the job text, boosted by action verbs ("built", "designed", "led", …).
- **Experience features** compare parsed years of experience with the job's minimum and level.
- **Project features** count parsed project entries as applied-skill evidence.

## 3.3 Causality and fairness are enforced by construction

The parser is fault-tolerant: anything it cannot determine lands in `unknownFields` and is **reported, never guessed** — the parser cannot leak invented data into the score. The engine has no code path that reads personal characteristics; this is a structural property of its input types (`RankInput` in `engine.ts`), not a policy comment. The same engine powers the live match % on the job list, so the candidate sees the same score the recruiter will see at apply time.

**Table 3.1: The five scoring components and weights (must sum to 100).**

| Component | Weight | Construction |
|---|---|---|
| Required skills | 40 | share of job's required skills found in resume (normalized) |
| Preferred skills | 20 | share of preferred skills found |
| Role relevance | 20 | stop-word-filtered keyword overlap + action-verb boost |
| Experience | 15 | parsed years vs. minimum + level fit |
| Projects | 5 | parsed project entries as evidence |
| **Total** | **100** | enforced by `validateWeights()` at runtime |

<div class="page-break"></div>

# CHAPTER 4 — Validation Design and Leakage Controls

## 4.1 Why naive testing is unsuitable

A web platform's failure modes are not random: they are auth, authorization, injection, and data-isolation bugs. Randomly splitting tests would hide exactly these. The implemented verification therefore separates **unit tests** (pure logic: ranking, skills, schemas, CSV escaping, file checks) from **integration tests** (real HTTP route handlers against a shared SQLite test database, serialized via `vitest.config.ts` + `tests/global-setup.ts`), then a **production build**, then **live smoke tests** against a running dev server.

**Figure 4.1: Verification pipeline.**

```
unit tests (5 suites) ──► integration tests (4 suites) ──► tsc --noEmit
                                                              │
                                                              ▼
                                              next build ──► dev server ──► curl smoke tests
                                                              (31 pages, auth, rate limit,
                                                               resume pipeline, exports, 404s)
```

## 4.2 Leakage and validity controls

**Table 4.1: Validity and leakage controls in the implemented system.**

| Risk | Control implemented | Verified by |
|---|---|---|
| Score leakage from personal data | Engine input types exclude personal fields | unit tests + code contract |
| Future-data leakage into features | Parser uses only the uploaded file; no external data | resume-pipeline integration test |
| Cross-company data access | companyId filter in every HR query; foreign IDs → 404 | integration test + smoke test |
| Unauthenticated access | middleware JWT + role check; API guards return 401/403 | integration + smoke (307) |
| Brute force | token-bucket rate limit, 10/min/IP on auth routes | smoke test (429 on 11th) |
| Malicious upload | ≤5 MB, magic bytes, random storage name, ownership check on download | unit + integration + smoke (200/401/403) |
| CSV formula injection | escape `= + - @` cells | unit test |
| Config leakage | `/api/health` returns booleans/counts only, no secrets | health integration test |
| Duplicate applications | `@@unique([jobId, candidateId])` | integration test |

<div class="page-break"></div>

# CHAPTER 5 — Scoring Models and Configuration

## 5.1 Model families

**Table 5.1: Model families and fixed configuration controls.**

| Family | Role | Fixed controls |
|---|---|---|
| `rule-based-v1` (default) | Production scoring engine | 5 weighted components; weights validated to sum to 100; deterministic; evidence attached |
| Ollama provider (optional) | Alternative second-opinion scorer | local-only; app never depends on it; `method="ollama"` recorded |

## 5.2 Configuration search

Unlike a hyperparameter search, the only configurable surface is the weight vector, overridable via the `RANKING_WEIGHTS` env JSON. `getWeights()` merges it over `DEFAULT_WEIGHTS` and `validateWeights()` rejects any vector that is negative or does not sum to exactly 100 — a misconfiguration fails loudly instead of silently skewing scores. The methodology version (`rule-based-v1`) is stored with every score, so results remain interpretable if weights ever change.

## 5.3 The scoring function

For application *i*, with component scores *s₁…s₅* in their weight ranges:

```
overall(i) = clamp( s₁ + s₂ + s₃ + s₄ + s₅ , 0, 100 )
```

Each component emits `ScoreComponent { score, max, detail }`, and every matched skill emits an `EvidenceItem { component, detail, snippet }` where `snippet` is the exact resume line that proves the match.

---
<div class="page-break"></div>

# CHAPTER 6 — Evaluation Metrics, Baselines, and Uncertainty

## 6.1 Metric definitions

**Table 6.1: Metric definitions used in verification.**

| Metric | Definition | Target |
|---|---|---|
| Test pass rate | passed / total vitest cases | 72/72 = 100% |
| Type errors | `tsc --noEmit` diagnostics | 0 |
| Build status | `next build` exit code | 0 |
| Auth guard | unauthenticated `/candidate/*` response | 307 redirect |
| Rate limit | 11th auth request within 60 s | 429 |
| Resume pipeline | upload → parse status | COMPLETED |
| Download permissions | owner / anonymous / other user | 200 / 401 / 403 |
| Page availability | all 31 routes as authorized user | 200 |
| Data isolation | cross-company HR access | 404 |
| Score bounds | every component in [0, max]; overall in [0, 100] | enforced by unit tests |
| Weight validity | weights sum to exactly 100 | enforced at runtime |

## 6.2 Baselines

The natural baseline for an automated ranker is **manual review** (a recruiter reading resumes unaided): the engine's value claim is speed plus consistency plus *visible evidence*, not clairvoyance. The platform records the baseline implicitly: every application carries its score breakdown, so a human can always audit or override the machine. Directional claims ("the model predicts hiring success") are **not** made — the score measures resume–job fit only.

## 6.3 Uncertainty

Each score carries a `confidence` level (HIGH / MEDIUM / LOW) derived from parse completeness: HIGH when the resume parsed fully, LOW when only raw text was available. Confidence is stored with the score and shown in the UI, so a low-confidence score is visibly flagged rather than silently trusted.

<div class="page-break"></div>

# CHAPTER 7 — Aggregate Empirical Results

## 7.1 Evaluation inventory

The evidence comprises the 2026-11-28 verification run on git commit `4aa6205`: 9 test files (5 unit + 4 integration), 72 test cases, one type-check, one production build, and a curl smoke-test ledger against the dev server.

**Figure 7.1: Verification ledger summary by suite.**

```
unit:        ranking ████████████████████ skills █████ schemas █████ csv ███ files ████  → all pass
integration: auth ██████████████ applications ████████████ resume-pipeline ████████ health ████ → all pass
typecheck:   clean        build: OK
smoke:       307 ✓  429 ✓  register/login/logout ✓  upload→COMPLETED ✓  200/401/403 ✓  31 pages 200 ✓  CSV ✓  404 ✓
```

**Table 7.1: Automated test suites and outcomes.**

| Suite | File | Cases | Outcome |
|---|---|---|---|
| ranking (unit) | `tests/unit/ranking.test.ts` | weights sum 100, bounds 0–100, evidence, invalid weights rejected | pass |
| skills (unit) | `tests/unit/skills.test.ts` | normalization, dictionary | pass |
| schemas (unit) | `tests/unit/schemas.test.ts` | Zod accept/reject | pass |
| csv (unit) | `tests/unit/csv.test.ts` | formula-injection escaping | pass |
| files (unit) | `tests/unit/files.test.ts` | magic bytes, size, random names | pass |
| auth (integration) | `tests/integration/auth.test.ts` | register/login/cookie/401/429 | pass |
| applications (integration) | `tests/integration/applications.test.ts` | apply→score, duplicate block, transitions, withdraw, 404 | pass |
| resume pipeline (integration) | `tests/integration/resume-pipeline.test.ts` | upload→extract→parse→COMPLETED, download perms | pass |
| health (integration) | `tests/integration/health.test.ts` | env booleans + DB counts, no secrets | pass |
| **Total** | 9 suites | **72** | **72/72 pass** |

**Table 7.2: HTTP smoke-test ledger (dev server, curl).**

| Check | Expected | Observed |
|---|---|---|
| GET `/candidate/dashboard` unauthenticated | 307 → login | ✅ 307 |
| 11 rapid POSTs to login route | 429 | ✅ 429 |
| register → login → logout | cookie set/cleared | ✅ |
| POST resume upload (generated PDF) | parsingStatus COMPLETED | ✅ |
| GET resume download: owner / anon / other | 200 / 401 / 403 | ✅ ✅ ✅ |
| All 31 pages as authorized user | 200 | ✅ |
| CSV exports (applications, applicants, analytics) | 200, escaped | ✅ |
| HR of company A → company B job | 404 | ✅ |
| `GET /api/health` (local + Vercel) | ok:true + counts | ✅ |

## 7.2 Headline results

All 72 automated tests pass, the type-check is clean, the production build succeeds, and every smoke-test expectation was observed. The scoring engine is deterministic and bounded: unit tests pin the weight sum to 100 and every score to [0, 100], with evidence attached to each matched skill.

## 7.3 Claims discipline

**Table 7.3: Claims supported by the current verification vs. claims that remain unsupported.**

| Supported by evidence | Not supported (and not claimed) |
|---|---|
| Engine is deterministic, bounded, explainable, fair-by-input | That scores predict hiring success or job performance |
| Auth, rate limit, isolation, upload safety behave as specified | Security against all future attacks (no system can claim this) |
| Resume pipeline parses common PDF/DOCX layouts | Perfect parsing of exotic resume formats |
| App builds and deploys on Vercel with health checks | Durable file storage on Vercel (`/tmp` is per-invocation) |
| Demo data is reproducible via `npm run db:seed` | Anything about real-world recruiter behavior |

<div class="page-break"></div>

# CHAPTER 8 — Reproducibility and Report Generation

## 8.1 Artifact map

**Table 8.1: Principal reproducibility artifacts.**

| Artifact | Path | Purpose |
|---|---|---|
| Source code | `src/` (≈10,000 LOC) | the system under study |
| Schema (SQLite) | `prisma/schema.prisma` | 14 models, local dev |
| Schema (Postgres) | `prisma/schema.postgres.prisma` | same models, Vercel |
| Seed | `prisma/seed.ts` | fixed demo universe |
| Tests | `tests/` (9 test files, 72 cases) | verification ledger |
| Git history | 7 commits on `main` | versioned lineage (`4aa6205` = frozen snapshot) |
| Reports | `docs/PROJECT-REPORT.*`, `docs/TECHNICAL-REPORT.*` | this document + the narrative report |
| Report generator | `scripts/build-report-html.mjs` | Markdown → print-ready HTML |
| Deploy recipe | `README.md` "Deploying to Vercel" | tested production steps |

## 8.2 Reproduce the verification

```bash
cd hirerank
git checkout 4aa6205
npm install                 # runs prisma generate
cp .env.example .env        # set DATABASE_URL, SESSION_SECRET, RESUME_STORAGE_DIR
npm run db:push && npm run db:seed
npm run typecheck           # expect: clean
npm run test                # expect: 72/72 pass
npm run build               # expect: success
npm run dev                 # then re-run the curl smoke tests from §7.2
```

## 8.3 Reproduce the deployment

Set Vercel build command to `npm run build:vercel`, set `DATABASE_URL` (Postgres), `SESSION_SECRET`, `RESUME_STORAGE_DIR=/tmp/resumes`, push the schema (`prisma db push --schema=prisma/schema.postgres.prisma`), seed against the Postgres URL, redeploy, and check `GET /api/health`. Live instance: `https://hirerank-4.vercel.app`.

## 8.4 Compile this report

This report is generated from Markdown parts (`docs/tech-report-parts/`) concatenated into `docs/TECHNICAL-REPORT.md`, then rendered to print-ready HTML by `scripts/build-report-html.mjs` (marked + A4 print CSS) and to PDF via headless Chrome `--print-to-pdf`. Dynamic values (commit hash, test counts, route counts) were read from the repository artifacts, not copied by hand.

<div class="page-break"></div>

# Bibliography

1. Next.js documentation — App Router, middleware, route handlers. https://nextjs.org/docs
2. Prisma documentation — schema, relations, SQLite/PostgreSQL providers. https://www.prisma.io/docs
3. Panva, J. — jose: JSON Web Token signing/verification. https://github.com/panva/jose
4. OWASP Cheat Sheet Series — Authentication, Session Management, CSV Injection. https://cheatsheetseries.owasp.org
5. Mozilla — pdf.js (pdfjs-dist). https://github.com/mozilla/pdf.js
6. Williamson, M. — mammoth.js (DOCX → text/HTML). https://github.com/mwilliamson/mammoth.js
7. CVE-2025-66478 — Next.js React Server Components vulnerability; patched in 15.1.12. https://nvd.nist.gov
8. Vitest — testing framework. https://vitest.dev · Tailwind CSS. https://tailwindcss.com · recharts. https://recharts.org
9. Breiman, L. — Random forests (referenced for ensemble intuition in the optional provider design). Machine Learning, 45:5–32, 2001.
10. Vercel documentation — builds, environment variables, serverless functions. https://vercel.com/docs

---

*End of technical report — HireRank v1.0.0 — verification run 2026-11-28, git 4aa6205.*
