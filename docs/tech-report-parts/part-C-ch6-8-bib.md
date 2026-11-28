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
