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
