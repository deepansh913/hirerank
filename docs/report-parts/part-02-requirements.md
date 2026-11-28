<div class="page-break"></div>

# 3. Requirements Analysis

## 3.1 Existing System vs Proposed System

| Aspect | Existing way (manual / generic job boards) | HireRank (proposed system) |
|---|---|---|
| Resume review | Recruiter reads every resume by hand | Engine pre-ranks applicants with an explainable score |
| Candidate feedback | None — applications vanish | Candidate sees match %, matched/missing skills and evidence |
| Resume handling | Files stay as attachments | PDF/DOCX parsed into structured, editable data |
| Hiring pipeline | Spreadsheets / email threads | Kanban-style pipeline with status history and notes |
| Data isolation | N/A | HR users can only see their own company's data (enforced in DB queries) |
| Reporting | Manual copy-paste | One-click CSV exports (applicants, analytics, applications) |
| Cost | Paid ATS subscriptions | Runs locally with zero external API cost |

## 3.2 Feasibility Study

**Technical feasibility — HIGH.** Every component uses mature, well-documented open-source technology (Next.js, Prisma, SQLite/PostgreSQL). No exotic hardware or paid services are required. The scoring engine is pure TypeScript and runs anywhere.

**Operational feasibility — HIGH.** The app mirrors the real hiring workflow (post job → receive applications → review → shortlist → hire), so recruiters and candidates need no special training. Demo accounts and a seed script make evaluation immediate.

**Economic feasibility — HIGH.** All dependencies are free and open-source. Deployment options range from free local development to Vercel's free/hobby tier. The optional Ollama AI runs locally at no API cost.

**Schedule feasibility — MET.** The project was designed, built, tested, documented and deployed within the available time; each phase was committed to git separately (6 commits), so progress is auditable.

## 3.3 Functional Requirements

Functional requirements (FR) describe **what the system must do**. They are numbered for traceability.

### Authentication & accounts
| ID | Requirement |
|---|---|
| FR-01 | A visitor can register as a **Candidate** or as **HR** (separate forms), with validated name/email/password. |
| FR-02 | A registered user can log in and log out; the session is a signed JWT stored in an httpOnly cookie. |
| FR-03 | Passwords are never stored in plain text — only a bcrypt hash. |
| FR-04 | Auth endpoints are rate-limited per IP (stops password guessing). |
| FR-05 | Pages under `/candidate` require a CANDIDATE session; pages under `/hr` require an HR session; wrong role → redirect to the correct login. |

### Candidate features
| ID | Requirement |
|---|---|
| FR-06 | Browse and search published jobs by keyword, location, employment type, workplace type, experience level and salary; saved-jobs-only filter. |
| FR-07 | See a live **match %** for each job based on the candidate's profile/resume. |
| FR-08 | Upload a resume (PDF or DOCX, ≤ 5 MB, type verified by magic bytes); the file is stored under a random server-side name. |
| FR-09 | The uploaded resume is automatically parsed into structured data (contact, skills, experience, education, projects); the candidate can review and correct it. |
| FR-10 | Apply to a job in one click with a cover letter and a chosen resume; the application is **automatically scored** on submit. |
| FR-11 | Track all applications with full score breakdown, evidence snippets, status history; withdraw an application. |
| FR-12 | Save jobs for later; receive in-app notifications; export own applications as CSV. |

### HR features
| ID | Requirement |
|---|---|
| FR-13 | Create/edit/publish/close jobs with requirements, skills, salary, location, openings and deadline. |
| FR-14 | See all applicants for a job, ranked by score, with filter/search/compare/shortlist. |
| FR-15 | Change an application's status (APPLIED → UNDER_REVIEW → SHORTLISTED → INTERVIEW → HIRED/REJECTED); every change is recorded in a history table with actor and note. |
| FR-16 | Add private notes on a candidate; view the candidate's parsed resume and evidence. |
| FR-17 | Kanban-style pipeline board per job; analytics page with charts; CSV exports (applicants, analytics). |
| FR-18 | All HR data is **scoped to the HR user's own company** — requesting another company's data returns 404. |

### System features
| ID | Requirement |
|---|---|
| FR-19 | Every application gets an explainable score (breakdown + matched/missing skills + evidence + confidence). |
| FR-20 | Audit log records important actions (logins, status changes, uploads…) with actor and timestamp. |
| FR-21 | A public `GET /api/health` endpoint reports env/DB status (no secrets) for deployment checks. |

## 3.4 Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | httpOnly cookies, HS256-signed JWT, bcrypt password hashing, Zod validation on all inputs, rate limiting, file type/size checks, CSV-injection escaping. |
| NFR-02 | Privacy / fairness | Scoring never uses name, photo, age, gender, nationality or other personal characteristics — only job-relevant evidence. |
| NFR-03 | Performance | Pages are server-rendered; DB queries are indexed (companyId, status, createdAt, candidateId, jobId); resume files are streamed. |
| NFR-04 | Reliability | Type-check clean, 72/72 tests passing, production build verified, health endpoint for monitoring. |
| NFR-05 | Usability | Plain language UI, consistent design system (shadcn-style components + Tailwind), toasts for feedback, responsive layout, dark/light theme toggle. |
| NFR-06 | Maintainability | Layered architecture (app → actions → services → lib), strict TypeScript, README with setup/deploy docs, git history. |
| NFR-07 | Portability | Runs locally (SQLite) and on Vercel (PostgreSQL) via a separate schema file and `build:vercel` script. |

## 3.5 Actors and Use Cases

**Actors:**

```
                 ┌─────────────┐
                 │   Visitor   │  (not logged in: browse public pages, register, log in)
                 └──────┬──────┘
                        │ registers / logs in
              ┌─────────┴─────────┐
              ▼                   ▼
        ┌───────────┐       ┌───────────┐
        │ Candidate │       │    HR     │  (recruiter, belongs to one Company)
        └─────┬─────┘       └─────┬─────┘
              │                   │ belongs to
              │            ┌──────┴──────┐
              │            │   Company   │
              └────────────┴─────────────┘
```

**Use case diagram (systematic text form):**

```
┌──────────────────────────── HireRank ────────────────────────────┐
│                                                                  │
│  Visitor ── UC-01 Register ──┐                                  │
│          ── UC-02 Log in ─────┼──► (becomes Candidate or HR)   │
│                               │                                  │
│  Candidate ── UC-03 Browse/search jobs                           │
│            ── UC-04 View match %                                │
│            ── UC-05 Upload & parse resume                        │
│            ── UC-06 Apply (auto-scored)                         │
│            ── UC-07 Track applications / withdraw                │
│            ── UC-08 Save jobs, notifications, CSV export         │
│                                                                  │
│  HR ── UC-09 Manage jobs (CRUD, publish/close)                   │
│      ── UC-10 Review ranked applicants (filter/compare)         │
│      ── UC-11 Change status (history recorded)                   │
│      ── UC-12 Notes, pipeline board, analytics, CSV exports      │
│                                                                  │
│  System ── UC-13 Score application (explainable engine)          │
│         ── UC-14 Write audit log                                │
│         ── UC-15 Health check (/api/health)                     │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

**Use case descriptions (selected):**

| UC | Name | Main flow | Alternative flows |
|---|---|---|---|
| UC-02 | Log in | Enter email+password → server verifies bcrypt hash → JWT cookie set → redirect to role dashboard | Wrong credentials → 401; too many attempts → 429 |
| UC-06 | Apply | Choose job + resume + cover letter → create Application → run scoring engine → store ApplicationScore → notify HR | No resume uploaded → prompt upload; already applied → blocked (unique constraint) |
| UC-10 | Review applicants | Open job → applicants table sorted by score desc → filter/search/compare → open candidate detail | Cross-company job → 404 |
| UC-13 | Score application | Extract job requirements → match skills (normalized dictionary) → compute 5 weighted components → attach evidence snippets → confidence level → save | Resume parse failed → score from raw text only, confidence LOW |

---
