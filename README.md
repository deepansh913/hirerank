# HireRank

**AI-powered resume ranking and recruitment platform.** Candidates upload a
resume (PDF/DOCX), get parsed automatically, and apply to jobs with one click.
Recruiters (HR) manage jobs, see every applicant ranked by an **explainable,
deterministic scoring engine**, move candidates through a pipeline, compare
finalists side by side, and export data as CSV.

On top of that, HireRank is a **career ecosystem**: personalized **career
roadmaps** built from your skill gaps, a local-AI **Career Copilot** with six
specialist modes, a **job readiness** analysis on every job page, and a
**portfolio** with GitHub verification — all in a premium dark-first design.

HireRank works **with zero external AI API calls** — the ranking engine is a
transparent rule-based scorer (0–100) that always shows its breakdown,
matched/missing skills, and verbatim evidence snippets from the resume. A
local [Ollama](https://ollama.com) model is *optional*: it refines ranking
slightly and powers the Career Copilot. When no model is configured, the
copilot says so and gives honest rule-based guidance — it never pretends to
be an AI.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15.1.12 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS v3, dark mode, responsive |
| Database | Prisma 6 + SQLite (dev) — schema is Postgres-ready |
| Validation | Zod (all API inputs + forms) |
| Auth | bcryptjs password hashes + HS256 JWT in httpOnly cookie (`jose`) |
| Sessions | Edge middleware route protection + server-side guards |
| Resume parsing | pdfjs-dist (PDF), mammoth (DOCX), custom heuristic parser |
| Ranking | Custom deterministic rule-based engine (`rule-based-v1`), optional Ollama blend |
| Career AI | Local Ollama via provider interface (optional) + honest offline fallback |
| Charts | recharts |
| Markdown | react-markdown + remark-gfm (Career Copilot replies) |
| Rate limiting | In-memory per-IP limiter on auth + upload routes |
| Tests | Vitest (unit + integration against a dedicated SQLite test DB) |

## Quick start

Requires **Node.js ≥ 20** (developed on Node 22) and npm.

```bash
# 1. Install dependencies (also runs `prisma generate` via postinstall)
npm install

# 2. Configure environment
cp .env.example .env
#    then set at least DATABASE_URL and SESSION_SECRET:
#    SESSION_SECRET="$(openssl rand -hex 32)"

# 3. Create the database schema
npm run db:migrate        # or: npm run db:push

# 4. Seed demo data (2 companies, 2 HR users, 2 candidates, 5 jobs,
#    real generated-PDF resumes, 4 scored applications, a career roadmap,
#    a portfolio project and a Career Copilot conversation for Alice)
npm run db:seed

# 5. Run the dev server
npm run dev               # http://localhost:3000
```

### Demo accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| HR @ TechNova | `hr@technova.io` | `Password123` |
| HR @ CloudPeak | `hr@cloudpeak.io` | `Password123` |
| Candidate | `alice@example.com` | `Password123` |
| Candidate | `bob@example.com` | `Password123` |

Seeded applications (visible in HR pipeline / candidate dashboards):
Alice → TechNova Backend Engineer **91.9 (SHORTLISTED)**, Alice → Frontend
**43.9 (APPLIED)**, Bob → Frontend **88.3 (INTERVIEW)**, Bob → Backend
**25.1 (REJECTED)**.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest: unit + integration tests |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:push` | `prisma db push` (no migration files) |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Prisma Studio GUI |

## Features

### Candidates
- Register/login, profile (headline, summary, links, location, phone)
- Resume upload (PDF/DOCX, ≤ 5 MB, magic-byte validated, stored under a
  random server-side name) with automatic text extraction + parsing
  (name, contact, skills, experience, education, projects; unknown fields
  are reported, never guessed) and manual correction of parsed data
- **Resume Maker** (`/candidate/resume-builder`) — build a resume from
  scratch or prefilled from your profile: contact, summary, experience with
  impact bullets, projects, education, skills, certifications; three
  templates (Classic / Modern / Compact); live A4 preview; export to PDF via
  the browser's print dialog (print CSS prints only the resume page);
  copy-as-plain-text for pasting into application forms
- Browse & search published jobs (keyword, location, type, workplace,
  experience level, salary, saved-only) with a live **match %** per job
- One-click apply with cover letter + resume choice; auto-scored on submit
- Application tracking with full score breakdown, evidence snippets, status
  history, and withdraw
- Save jobs, notifications center, settings: change password, export all
  personal data (JSON), delete account

### HR / recruiters (scoped to their own company)
- Company profile; job CRUD (draft/publish/close), duplicate, delete drafts
- Applicants table per job: sortable by score/date/name, status filter,
  CSV export, multi-select (max 4) → **compare view**
- Candidate detail: resume text, score breakdown + evidence, status changer
  with notes, private notes, interview scheduling (auto-moves to INTERVIEW)
  + feedback, manual re-score
- **Pipeline board** (kanban: Applied → Under Review → Shortlisted →
  Interview → Hired / Rejected / Withdrawn) with job filter
- **Analytics** dashboard (7/30/90/365 days): totals, funnel, rates,
  trend, per-job and per-status charts (recharts) + CSV export
- Notifications, settings: password change, analytics CSV export, account
  deletion

### Scoring — explainable & fair
- Deterministic rule-based engine, methodology version `rule-based-v1`:
  - Required skills **40** · Preferred skills **20** · Experience **15** ·
    Role relevance **20** (50 % keyword coverage = full marks) · Projects **5**
  - Weights must sum to 100 (validated at startup; overridable via the
    `RANKING_WEIGHTS` env var, e.g. `RANKING_WEIGHTS='{"requiredSkills":50,...}'`)
- Every score ships with: per-component breakdown, matched/missing skills,
  verbatim evidence snippets (±110 chars around the match, word-boundary
  matched) marked `demonstrated` (action verb) or `mentioned`, and a
  confidence level (HIGH/MEDIUM/LOW)
- **Fairness:** the engine only reads resume *content* (skills, experience,
  role relevance, projects). It never scores name, gender, age, photo,
  address, nationality, or any other personal characteristic.
- Optional Ollama: if `OLLAMA_BASE_URL` + `OLLAMA_MODEL` are set, a local LLM
  assessment is blended 70 % rule-based / 30 % LLM, but only when the LLM
  score is close to the deterministic one; the explainable breakdown and
  evidence always come from the rule-based engine. Without Ollama the app is
  fully functional.

### Career ecosystem

- **Personalized career roadmaps** (`/candidate/roadmaps`) — pick a target
  role, or open any job and choose **“Prepare for this job”**. The generator
  analyses the job's required/preferred skills against your profile + resume
  and produces phases with rich tasks (learn / practice / project /
  assessment / reading), a gap-closing phase first, and **verified learning
  resources** (every URL was fetched and confirmed live on 2026-11-28 — see
  `docs/PRODUCT_RESEARCH.md` §9). Track progress per task; **regeneration
  creates a new version and preserves completed progress** by stable task key.
- **Skill-gap analysis** — every skill gets a status: `DEMONSTRATED`,
  `PARTIAL`, `NEEDS_IMPROVEMENT`, `NOT_EVIDENCED`, or `OPTIONAL`, with the
  resume evidence snippet that justifies it.
- **Career Copilot** (`/candidate/assistant`) — six modes (Career Mentor,
  Resume Expert, Interview Coach, Learning Tutor, Job Match Advisor, Roadmap
  Guide) with streaming replies, stop / regenerate / copy, conversation
  history grouped by date with auto-titles, and per-IP + per-user + daily
  rate limits. Context is **scoped to your own data only**; user text is
  treated as untrusted data (prompt-injection defence). With no local model
  configured it replies with clearly-labelled rule-based guidance — never a
  fake AI answer.
- **Job readiness** — every job page shows your live resume match score, a
  skill readiness analysis, and the “Prepare for this job” action. Applying is
  **never gated** on any score or roadmap.
- **Portfolio** (`/candidate/profile`) — add projects with GitHub links;
  “Verify” actually fetches the repository from the GitHub API and only then
  marks it verified (with its star count). Unfetchable links stay unverified.
- **Premium design** — dark-first “Graphite & Copper” theme (palette tokens in
  `src/app/globals.css`), Inter + Instrument Serif, scroll-reveal animations
  that respect `prefers-reduced-motion`, and a landing page whose interactive
  demo runs the **real** `rankResume` engine in the browser. No fabricated
  logos, testimonials or statistics anywhere.
- **100-point ATS audit** — every resume gets a deterministic,
  explainable machine-readability score (contact details, standard sections,
  skills breadth, impact & results, ideal length, ATS clarity) with actionable
  tips for every lost point. Runs on the Resumes page — no AI required.
- **AI recruiter tools** — on every candidate page: an interview-question
  generator (behavioral + technical + situational, with what to look for) and
  an email drafter (rejection / interview invite / offer / follow-up). Both
  run on the configured AI provider and fall back to clearly-labelled
  rule-based output when it is offline. HireRank never sends emails itself.
- **Performance** — heavy client libraries are lazy-loaded (react-markdown,
  recharts), dynamic pages ship instant loading skeletons, and the landing
  page is fully static. Measured First Load JS: assistant 175 → 143 kB,
  analytics 222 → 107 kB.

Research behind these features: `docs/PRODUCT_RESEARCH.md`. Test evidence:
`docs/FEATURE_TEST_REPORT.md`.

## Security notes

- Passwords hashed with bcrypt; sessions are HS256 JWTs in `httpOnly`,
  `SameSite=Lax` cookies (Secure in production); middleware (edge, jose only)
  protects `/candidate/*` and `/hr/*` and redirects authed users away from
  `/auth/*`; every server action re-checks authorization (HR data is always
  scoped by `companyId`)
- Auth + upload endpoints are rate-limited (10 req/min/IP)
- Uploads validated by extension **and** magic bytes (`%PDF`, `PK\x03\x04` +
  `word/` check for DOCX); client MIME type is ignored; size cap enforced;
  files stored under UUID names with path-traversal guards
- CSV export cells are sanitized against formula injection (`=`, `+`, `-`,
  `@`, tab, CR get a `'` prefix)
- Security headers (nosniff, X-Frame-Options: DENY, referrer policy) set in
  middleware; audit log for sensitive actions
- Login returns the same error for unknown email and wrong password (no user
  enumeration)

## API routes

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /api/auth/candidate/register` | public (rate-limited) | Create candidate account |
| `POST /api/auth/candidate/login` | public (rate-limited) | Candidate login → session cookie |
| `POST /api/auth/hr/register` | public (rate-limited) | Create HR account + company |
| `POST /api/auth/hr/login` | public (rate-limited) | HR login → session cookie |
| `POST /api/auth/logout` | any | Clear session cookie |
| `POST /api/resumes/upload` | candidate | Multipart `file` → validate, store, extract, parse |
| `GET /api/resumes/[id]/download` | owner / HR of applicant's job | Download original resume file |
| `GET /api/candidate/export` | candidate | Export all personal data as JSON |
| `GET /api/hr/jobs/[jobId]/applicants/export` | HR (own company) | Applicants + scores as CSV |
| `GET /api/hr/analytics/export?days=N` | HR (own company) | Analytics summary as CSV |
| `POST /api/assistant/chat` | candidate | Career Copilot turn (SSE stream: `delta` / `done` / `error` events) |
| `GET /api/assistant/status` | candidate | Is the local AI (Ollama) reachable? (host only, never the full URL) |

All other mutations go through server actions in `src/actions/`.

## Project structure

```
src/
  app/                  # App Router pages + API routes
    (public)/           # landing, about, privacy, terms
    auth/               # login/register (candidate + hr)
    candidate/          # candidate area (protected)
    hr/                 # recruiter area (protected, company-scoped)
    api/                # REST endpoints (auth, resumes, exports)
  actions/              # server actions (candidate, hr, notifications, account)
  components/           # ui primitives, shared, candidate/, hr/, notifications/
  lib/
    auth/               # session (jose JWT), password (bcrypt), guards
    db/                 # Prisma client singleton
    security/           # rate-limit, csv sanitization
    storage/            # upload validation + storage (traversal-safe)
    validation/         # Zod schemas
    types.ts            # domain types + status transition map
    env.ts              # validated env access
  services/
    auth/               # register/login/changePassword
    applications/       # submit, auto-score, status transitions, scoping
    ranking/            # engine (pure), skills dictionary, ollama provider
    resume/             # extraction (pdfjs/mammoth), parsing (heuristics)
    roadmap/            # catalog (verified resources), skill-gap, generator, service
    assistant/          # providers (Ollama + Gemini), prompts, scoped context, service
    ai/                  # recruiter tools: interview questions + email drafter
    ats/                 # 100-point ATS resume audit (pure engine + service)
    resume-builder/     # Resume Maker: Zod-validated content, CRUD, prefill, text render
    portfolio/          # projects + GitHub verification (fetches repo metadata)
    analytics/          # HR analytics aggregation
    notifications/      # notify helper
    audit.ts            # audit log
  middleware.ts         # edge route protection + security headers
prisma/                 # schema.prisma, migrations, seed.ts
tests/                  # vitest: unit + integration (own test.db)
scripts/                # load-env helper, pdf extraction check
storage/resumes/        # uploaded resume files (git-ignored)
```

## Visual guide

New to the codebase? Four animated diagrams explain the structure, the request
lifecycle, the AI streaming design, and the folder-name analogy.

```bash
# open in a browser
xdg-open docs/visual-guide/index.html      # Linux
start docs/visual-guide/index.html         # Windows / WSL
```

See [`docs/visual-guide/README.md`](docs/visual-guide/README.md) for what each
diagram covers and how the GIFs were rendered.

## Testing

```bash
npm test
```

- **Unit** (`tests/unit/`): ranking engine (weights, evidence, fairness —
  personal characteristics never affect the score), skill normalization,
  CSV sanitization, upload validation, Zod schemas
- **Integration** (`tests/integration/`, dedicated `prisma/test.db`):
  auth (register/login/session/password), application lifecycle (submit →
  auto-score → notify, duplicate/withdraw rules, cross-company FORBIDDEN,
  transition validation), resume pipeline (real generated PDF → extract →
  parse, storage traversal guards)
- **Career ecosystem** (added 2026-11-28): roadmap engine + service (23
  tests), Career Copilot (20), design system (17), feature e2e + regression
  (21), Gemini provider (14), Resume Maker (18), ATS audit (16), recruiter AI
  tools (15) — 144 new tests, the four original feature suites run 15×
  consecutively with zero failures (see `docs/FEATURE_TEST_REPORT.md`)
- Test files run sequentially (`fileParallelism: false`) because they share
  one SQLite file.

## Optional: AI providers (local Ollama or Google Gemini)

The Career Copilot picks its provider automatically: **Gemini** when
`GEMINI_API_KEY` is set, otherwise **local Ollama**, otherwise the honest
rule-based fallback.

```bash
# Option A — local Ollama (private, free, needs a GPU/large RAM for big models)
OLLAMA_BASE_URL="http://localhost:11434"
OLLAMA_MODEL="llama3.2"

# Option B — Google Gemini (hosted; free tier at https://aistudio.google.com)
GEMINI_API_KEY="AIza..."            # your key
GEMINI_MODEL="gemini-2.0-flash"     # optional; this is the default
```

- With Ollama set, `scoreApplication` also blends the LLM's overall score
  30 % into the deterministic 70 % (only when the LLM score is plausible);
  the breakdown and evidence always remain rule-based and explainable.
- With Gemini set, candidate context is sent to Google for processing — the
  copilot UI states this explicitly next to every reply.
- With neither, scoring is 100 % deterministic and the copilot replies with
  clearly-labelled rule-based guidance. Check availability any time at
  `GET /api/assistant/status` (returns the active provider + model, host
  only — never credentials).

## Deploying to Vercel

> **Common pitfall:** uploading files via the GitHub web UI ("Add files via
> upload") only commits the files you select. `prisma generate` (postinstall)
> fails on Vercel when `prisma/schema.prisma` is missing from the repo. Push
> the **full repo with git** instead. Also never commit `.env` — if it was
> uploaded once, rotate `SESSION_SECRET` afterwards (it stays in git history).

1. **Push the complete repo** (the local history is the complete, verified tree):
   ```bash
   git remote add origin https://github.com/<you>/Hirerank.git
   # If the remote main was created via web upload (unrelated history):
   git push --force-with-lease origin main
   # Otherwise a normal `git push origin main` works. Use a PAT when prompted.
   ```
2. **Create the Vercel project** from that repo (framework preset: Next.js).
   Set the **Build Command** to `npm run build:vercel` — this generates the
   Prisma client from `prisma/schema.postgres.prisma` (the repo's default
   `prisma/schema.prisma` stays SQLite for local dev) and then runs
   `next build`. `postinstall` (`prisma generate`) still succeeds because
   `prisma/schema.prisma` is committed.
3. **Set environment variables** in Vercel → Project → Settings → Environment
   Variables (Production + Preview):
   - `DATABASE_URL` — **Postgres** URL (SQLite does not work on Vercel's
     read-only serverless filesystem)
   - `SESSION_SECRET` — `openssl rand -hex 32` (rotate if an old `.env` leaked)
   - `SESSION_MAX_AGE` = `604800`, `MAX_RESUME_SIZE_MB` = `5`
   - `RESUME_STORAGE_DIR` = `/tmp/resumes` (the only writable path on Vercel;
     for durable storage use Vercel Blob/S3 and adapt `src/lib/storage/files.ts`)
   - optionally `OLLAMA_BASE_URL` / `OLLAMA_MODEL` (self-hosted Ollama only)
4. **Create the database and seed it** (run from your local machine, once):
   ```bash
   # 1. Create a Postgres DB (Vercel Postgres / Neon / Supabase) and copy its URL
   export PG="postgresql://user:pass@host/db?sslmode=require"

   # 2. Generate the Postgres client, push the schema, seed demo data
   npx prisma generate --schema=prisma/schema.postgres.prisma
   DATABASE_URL="$PG" npx prisma db push --schema=prisma/schema.postgres.prisma
   DATABASE_URL="$PG" npm run db:seed        # demo accounts: see "Demo accounts"

   # 3. Restore the local SQLite client for local development
   npx prisma generate
   ```
   (`db push` is enough for demos; for audited history use
   `prisma migrate dev --create-only --schema=prisma/schema.postgres.prisma`
   + `migrate deploy`. The committed `prisma/migrations/` are SQLite-flavored
   and must NOT be applied to Postgres.)
5. **Redeploy**, then verify the deployment:
   ```bash
   curl https://<your-app>.vercel.app/api/health
   # expect: {"ok":true, "env":{"DATABASE_URL":true,"SESSION_SECRET":true,...},
   #          "db":{"ok":true,"users":4,"companies":2,"jobs":5,"applications":4}}
   ```
   `/api/health` is a public diagnostic endpoint — it returns only env-var
   booleans and row counts, never secrets. If `db.ok` is false it tells you
   why (missing `DATABASE_URL`, unreachable host, missing tables).

**Runtime note:** on Vercel each serverless invocation is stateless — keep all
persistent state in Postgres and file storage outside the repo filesystem.
Resume files seeded from your local machine are written to your local
`storage/resumes/`; on Vercel, candidates should upload resumes through the
app (stored under `/tmp/resumes`, per-invocation). For durable file storage,
use Vercel Blob/S3.

**Known residual advisories** (only fixable via major upgrades, intentionally
not applied): `next` 15.1.x transitive `postcss` (fix: Next 16) and `zod` 3.x
GHSA-mrhx-c7xc-m3w5 memory-exhaustion on oversized collections (fix: zod 4;
mitigated here because all Zod inputs are size-capped). Dev-only vitest 2.x
advisories do not ship to production.

## Production checklist

- [ ] For hosted/serverless deployments use Postgres via
      `prisma/schema.postgres.prisma` (see "Deploying to Vercel") — the
      committed SQLite migrations must not be applied to Postgres; use
      `db push` or a fresh Postgres migration
- [ ] Set a strong `SESSION_SECRET` (`openssl rand -hex 32`); cookies are
      automatically `Secure` when `NODE_ENV=production`
- [ ] Serve behind HTTPS; keep the middleware security headers
- [ ] Configure SMTP env vars if email notifications are needed (the app
      works without them — notifications are in-app)
- [ ] Back up the database and `storage/resumes/` regularly
- [ ] Keep `RANKING_WEIGHTS` documented for your hiring policy; the
      methodology version (`rule-based-v1`) is stored with every score for
      auditability
- [ ] Review rate-limit settings for your traffic (in-memory limiter is
      per-instance; use Redis for multi-instance deployments)

## License

MIT
