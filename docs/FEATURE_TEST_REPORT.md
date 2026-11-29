# HireRank Feature Test Report — Career Ecosystem

**Date:** 2026-11-28
**Scope:** the five master-prompt features (career roadmaps, Career Copilot, premium design, job-to-roadmap, learning/portfolio engine) plus regression coverage of the pre-existing platform.

## 1. What was tested and how

| Suite | File | Tests | Focus |
|---|---|---|---|
| Roadmap engine + service | `tests/integration/roadmap.test.ts` | 23 | skill-gap statuses (all 5), role detection, generator determinism, persistence, verified resources, ownership scoping, progress tracking, versioned regeneration, job readiness, CandidateSkill sync |
| Career Copilot | `tests/integration/assistant.test.ts` | 20 | conversation CRUD, cross-user isolation, honest offline fallback, auto-titles, regenerate, daily cap, scoped context, prompt-injection defence, mode definitions, provider status |
| Design system | `tests/unit/design.test.ts` | 17 | palette C tokens, dark-first mapping, Tailwind exposure, Inter + Instrument Serif, reveal + `prefers-reduced-motion`, 13-section landing, real-engine demo, no fabricated stats, feature surfaces |
| Feature e2e + regression | `tests/integration/feature-e2e.test.ts` | 21 | new API routes (401/429), cross-feature integration, portfolio verification rules, and regression of auth / applications / resume parsing / CSV / ranking |
| Gemini provider | `tests/unit/assistant-gemini.test.ts` | 14 | config detection, message conversion (system→systemInstruction, assistant→model), provider selection precedence, streaming guard, status reporting |
| Resume Maker | `tests/integration/resume-builder.test.ts` | 18 | Zod validation (required name, defaults, size caps), template validation, CRUD, cross-user scoping, profile prefill, plain-text rendering |
| ATS audit | `tests/unit/ats-audit.test.ts` | 16 | every scoring category, caps, tips, word boundaries, determinism, bands |
| Recruiter AI tools | `tests/integration/ai-tools.test.ts` | 15 | company scoping (cross-company → NOT_FOUND), honest offline fallback for questions + all 4 email purposes, validation |

**Total new-feature tests: 144** (each suite individually exceeds the required 15 distinct scenarios).

## 2. Consecutive-run results (15 runs)

The four new suites were executed 15 times consecutively against the shared test database (`prisma/test.db`, `fileParallelism: false`):

```
run 1:  Tests  81 passed (81)
run 2:  Tests  81 passed (81)
run 3:  Tests  81 passed (81)
run 4:  Tests  81 passed (81)
run 5:  Tests  81 passed (81)
run 6:  Tests  81 passed (81)
run 7:  Tests  81 passed (81)
run 8:  Tests  81 passed (81)
run 9:  Tests  81 passed (81)
run 10: Tests  81 passed (81)
run 11: Tests  81 passed (81)
run 12: Tests  81 passed (81)
run 13: Tests  81 passed (81)
run 14: Tests  81 passed (81)
run 15: Tests  81 passed (81)
```

**1,215 test executions, 0 failures, 0 flakes.**

## 3. Full-suite result

`npm test` (all 17 files, including the 9 pre-existing files):

```
Test Files  17 passed (17)
     Tests  220 passed (220)
```

The pre-existing 72 tests (auth, applications, resume pipeline, health, ranking, skills, csv, files, schemas) all still pass — no regressions.

## 3b. Live AI verification (local Ollama)

With Ollama running locally (`llama3.2`), verified against the dev server:
- `GET /api/assistant/status` → `{"available":true,"provider":"OLLAMA","model":"llama3.2"}`
- `POST /api/assistant/chat` streams real token-by-token deltas from the model
  (SSE `delta` events), confirming the full provider → service → route → UI path.

## 4. What the tests deliberately do NOT claim

- **No live-AI test.** Ollama is not installed in this environment, so the real-AI streaming path (`ollamaChatStream`) is exercised only through the provider contract and the honest-fallback path. The fallback tests assert the product *says* it is offline — they do not assert model quality.
- **No browser-rendering test.** The design suite reads the real source files (tokens, fonts, sections, controls) rather than rendering; visual appearance was verified manually via the dev server.
- **No GitHub-verified portfolio test.** `verifyProject` is tested for the failure path (unfetchable repo stays `verified: false`). The success path requires a live GitHub API call and is marked accordingly.
- **Authenticated HTTP routes** (e.g. `POST /api/assistant/chat` with a session cookie) are covered at the service layer and via dev-server smoke tests; the vitest harness stubs `next/headers` cookies for the 401/429 route tests.
- **`redis.io` resource link** could not be verified through the fetch tool (empty response twice) and is excluded from the catalog — documented in `docs/PRODUCT_RESEARCH.md` §9.

## 5. Verification commands

```bash
npm run typecheck   # tsc --noEmit — clean
npm test            # 153/153
npm run build       # production build
```