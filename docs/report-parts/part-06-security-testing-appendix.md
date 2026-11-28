<div class="page-break"></div>

# 7. Security

Security was treated as a first-class requirement, not an afterthought. The measures below were all implemented and several were verified with live HTTP tests.

| Threat | Defense in HireRank | Where |
|---|---|---|
| Password theft | bcrypt hashing (never plain text) | `src/lib/auth/password.ts` |
| Session forgery | JWT signed with HS256 + server secret; httpOnly cookie (JS cannot read it); `SameSite=Lax`; `Secure` in production | `src/lib/auth/session.ts`, `src/middleware.ts` |
| Unauthorized page access | Middleware checks role per path prefix; API routes re-check and return 401/403 | `src/middleware.ts`, `src/lib/auth/guards.ts` |
| Cross-company data leaks | Every HR query is filtered by `companyId`; foreign IDs → 404 (verified) | services + smoke tests |
| Brute-force login | Token-bucket rate limit, 10 req/min per IP on auth routes → 429 (verified) | `src/lib/security/rate-limit.ts` |
| Malicious uploads | Size cap 5 MB + magic-byte check (real PDF/DOCX only) + random server-side filename; storage path never exposed; download route checks ownership (200/401/403 verified) | `src/lib/storage/files.ts`, `src/app/api/resumes/*` |
| Injection (SQL) | Prisma uses parameterized queries — no raw SQL anywhere | Prisma client |
| Injection (XSS) | React escapes output by default; no `dangerouslySetInnerHTML` with user data | React |
| CSV formula injection | Export cells starting with `= + - @` are escaped | `src/lib/security/csv.ts` |
| Invalid input | Zod schemas validate every form/API body server-side | `src/lib/validation/schemas.ts` |
| Missing config | `src/lib/env.ts` fails fast if `SESSION_SECRET`/`DATABASE_URL` are missing | `src/lib/env.ts` |
| Vulnerable dependencies | Next.js pinned to 15.1.12 (CVE-2025-66478), zod 3.25.76, mammoth 1.13.0; `npm audit` clean | package.json |
| Accountability | AuditLog records actor + action + entity for key events | `src/services/audit.ts` |

**Secrets handling:** `.env` is git-ignored; only `.env.example` is committed. (Note: an early web-upload of the repo accidentally committed a `.env` — it was removed and the secret rotated; the README documents rotation.)

# 8. Testing

**Tool:** vitest (unit + integration), with a shared SQLite test database and serialized test files (`tests/global-setup.ts`, `vitest.config.ts`).

| Suite | File | What it proves |
|---|---|---|
| Unit — ranking | `tests/unit/ranking.test.ts` | Weights sum to 100; scores bounded 0–100; matched/missing skills + evidence correct; invalid weights rejected |
| Unit — skills | `tests/unit/skills.test.ts` | Skill normalization ("React.js" = "React"), dictionary lookups |
| Unit — schemas | `tests/unit/schemas.test.ts` | Zod validation accepts good input, rejects bad (weak passwords, bad emails) |
| Unit — csv | `tests/unit/csv.test.ts` | CSV escaping of `= + - @` cells |
| Unit — files | `tests/unit/files.test.ts` | Magic-byte detection, random storage names, size limits |
| Integration — auth | `tests/integration/auth.test.ts` | Register → login → cookie → guarded route access; wrong password 401; rate limit 429 |
| Integration — applications | `tests/integration/applications.test.ts` | Apply → auto-score stored; duplicate apply blocked; status transitions + history; withdraw rules; cross-company 404 |
| Integration — resume pipeline | `tests/integration/resume-pipeline.test.ts` | Upload generated PDF → extract → parse → COMPLETED; download permissions |
| Integration — health | `tests/integration/health.test.ts` | `/api/health` reports env booleans + DB row counts, no secrets |

**Result: 72/72 tests pass**, `tsc --noEmit` clean, `next build` succeeds.

**Manual smoke tests (curl against the dev server):** unauthenticated `/candidate` → 307 redirect to login; 11th login attempt in a minute → 429; register/login/logout round-trip; resume upload → parse COMPLETED; resume download 200 (owner) / 401 (anonymous) / 403 (other candidate); all 31 pages → 200 when authorized; CSV exports → 200 with correct headers; HR from company A opening company B's job → 404.

# 9. Deployment

## 9.1 Local development

```bash
npm install                 # also runs prisma generate (postinstall)
cp .env.example .env        # set DATABASE_URL="file:./dev.db" and SESSION_SECRET
npm run db:push             # create schema
npm run db:seed             # demo data
npm run dev                 # http://localhost:3000
```

## 9.2 Vercel (production) — tested recipe

1. Set the Vercel **build command** to `npm run build:vercel` (generates the Prisma client from `prisma/schema.postgres.prisma`, then `next build`).
2. Set env vars in Vercel: `DATABASE_URL` (PostgreSQL, e.g. Neon), `SESSION_SECRET` (rotated, `openssl rand -hex 32`), `RESUME_STORAGE_DIR=/tmp/resumes`.
3. From a machine with the repo: `npx prisma db push --schema=prisma/schema.postgres.prisma`, then `DATABASE_URL=<pg> npm run db:seed`.
4. Redeploy. Verify with `GET /api/health` → `{"ok":true,"env":{...},"db":{"ok":true,"users":…,"companies":…,"jobs":…,"applications":…}}` (booleans/counts only — no secrets).

**Live demo:** `https://hirerank-4.vercel.app` (this exact flow was used; earlier login failures there were traced to missing env vars / unseeded Postgres, fixed via the health endpoint + recipe above).

**Note:** on Vercel, uploaded resumes go to `/tmp` (per-invocation, not durable) — fine for a demo; production should use Vercel Blob/S3 (documented in README).

# 10. Results and Verification Summary

| Check | Command | Result |
|---|---|---|
| Type safety | `npm run typecheck` | ✅ clean |
| Unit + integration tests | `npm run test` | ✅ 72/72 pass |
| Production build | `npm run build` | ✅ compiled |
| Auth guard | curl unauthenticated `/candidate/dashboard` | ✅ 307 → login |
| Rate limit | 11 rapid login attempts | ✅ 429 |
| Auth round-trip | register → login → logout | ✅ cookie set/cleared |
| Resume pipeline | upload PDF → status | ✅ COMPLETED, parsed data saved |
| Download permissions | owner / anonymous / other user | ✅ 200 / 401 / 403 |
| Pages | all 31 routes as authorized user | ✅ 200 |
| Exports | applicants / analytics / applications CSV | ✅ 200, escaped CSV |
| Data isolation | cross-company HR access | ✅ 404 |
| Deploy health | `GET /api/health` on Vercel | ✅ ok:true, DB counts |

# 11. Limitations and Future Work

1. **Resume parsing is heuristic** — it handles common resume layouts well but can miss exotic formats; unknown fields are reported rather than guessed, and manual correction is provided. A learned parser (or the optional Ollama provider) could improve recall.
2. **English-only keyword matching** in the relevance component.
3. **Resume files on Vercel live in `/tmp`** (not durable) — switch to Vercel Blob/S3 for production.
4. **In-memory rate limiter** — per-instance; use Redis for multi-instance deployments.
5. **No SSO/OAuth, no video interviews, no mobile app yet.**
6. **Future ideas:** interview scheduling UI on top of the `Interview` model, skill-gap learning roadmaps for candidates, bias audits of the engine over real datasets, multi-language support.

# 12. Conclusion

HireRank delivers a complete, working recruitment platform: secure role-based auth, job management, an automated resume parsing pipeline, and — the centerpiece — an **explainable, deterministic, fairness-by-design ranking engine** that shows its evidence. It runs with zero external API dependencies, is fully tested (72/72) and type-safe, builds for production, and is deployed live on Vercel with a health-check endpoint. The layered architecture and documentation (README + this report) make it easy to extend — which is exactly what the next iteration (career roadmaps, copilot, premium UX) builds on.

# 13. References

1. Next.js documentation — App Router, middleware, route handlers — https://nextjs.org/docs
2. Prisma documentation — schema, relations, SQLite/PostgreSQL — https://www.prisma.io/docs
3. jose (JWT) — https://github.com/panva/jose
4. OWASP — authentication, session management, CSV injection cheat sheets — https://owasp.org
5. pdfjs-dist (Mozilla) — https://github.com/mozilla/pdf.js ; mammoth (DOCX→HTML/text) — https://github.com/mwilliamson/mammoth.js
6. CVE-2025-66478 (Next.js RSC vulnerability) — patched by upgrading to Next.js 15.1.12
7. Vitest — https://vitest.dev ; Tailwind CSS — https://tailwindcss.com ; recharts — https://recharts.org
8. roadmap.sh, Greenhouse/Lever/Ashby, Jobscan/Teal — product research for ATS feature comparison (used during design)

---

<div class="page-break"></div>

# Appendix A — Full API Route List (11)

| Method | Route | Purpose | Auth |
|---|---|---|---|
| POST | `/api/auth/candidate/register` | Create candidate account | public (rate-limited) |
| POST | `/api/auth/candidate/login` | Candidate login → session cookie | public (rate-limited) |
| POST | `/api/auth/hr/register` | Create HR account (with company) | public (rate-limited) |
| POST | `/api/auth/hr/login` | HR login → session cookie | public (rate-limited) |
| POST | `/api/auth/logout` | Clear session cookie | session |
| POST | `/api/resumes/upload` | Upload + parse resume (multipart) | CANDIDATE |
| GET | `/api/resumes/[id]/download` | Download a resume file | owner only (200/401/403) |
| GET | `/api/candidate/export` | Candidate's applications as CSV | CANDIDATE |
| GET | `/api/hr/analytics/export` | HR analytics as CSV | HR (own company) |
| GET | `/api/hr/jobs/[jobId]/applicants/export` | Applicants of a job as CSV | HR (own company) |
| GET | `/api/health` | Env/DB status for deployment checks | public, no secrets |

# Appendix B — Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | `file:./dev.db` locally; PostgreSQL URL on Vercel |
| `SESSION_SECRET` | yes | HS256 signing key for session JWTs (`openssl rand -hex 32`) |
| `RESUME_STORAGE_DIR` | yes | Where uploaded resumes are stored (local dir; `/tmp/resumes` on Vercel) |
| `RANKING_WEIGHTS` | no | JSON override of scoring weights (must sum to 100) |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` | no | Optional local LLM provider for scoring |

# Appendix C — Demo Accounts (after `npm run db:seed`)

| Role | Email | Password |
|---|---|---|
| HR (Technova) | `hr@technova.io` | `Password123` |
| HR (CloudPeak) | `hr@cloudpeak.io` | `Password123` |
| Candidate | `alice@example.com` | `Password123` |
| Candidate | `bob@example.com` | `Password123` |

Seed also creates 2 companies, 5 published jobs, real generated-PDF resumes, and 4 scored applications.

# Appendix D — File Inventory and Line Counts

| Area | Files | Lines |
|---|---|---|
| `src/app` (pages + API routes) | 42 | 3,713 |
| `src/components` | 32 | 2,989 |
| `src/services` | 12 | 1,647 |
| `src/lib` | 12 | 930 |
| `src/actions` | 4 | 724 |
| `tests` | 8 | 1,084 |
| `prisma` + `scripts` | 4 | ≈ 1,400 |
| **Total** | **≈ 114 source files** | **≈ 12,500** |

Git history (6 commits): initial backend+auth+candidate pages → integration tests + README + verified build → security upgrades (Next 15.1.12 / CVE-2025-66478, zod, mammoth) + Vercel guide → `/api/health` + Postgres schema + deploy recipe → Postgres switch → this report.

---

*End of report — HireRank v1.0.0 — generated 2026-11-28.*
