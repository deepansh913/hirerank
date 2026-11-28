---

<div class="cover-page">

# HireRank

## AI-Powered Resume Ranking & Recruitment Platform

### Final Project Report

| | |
|---|---|
| **Project title** | HireRank — Explainable AI Resume Ranking & Recruitment Platform |
| **Type** | Full-stack web application (SaaS-style recruitment tool) |
| **Author** | Deepansh Asati |
| **Version** | 1.0.0 |
| **Date** | 2026-11-28 |
| **Status** | Completed, tested and deployed |
| **Repository** | `/home/deepansh/hirerank` (git, 6 commits) |
| **Live demo** | `https://hirerank-4.vercel.app` |

</div>

<div class="page-break"></div>

## Document Control

| Version | Date | Author | Changes |
|---|---|---|---|
| 0.1 | 2026-11-27 | Deepansh Asati | Initial build: auth, backend, candidate core pages |
| 0.2 | 2026-11-27 | Deepansh Asati | Integration tests, README, production build verified |
| 0.3 | 2026-11-27 | Deepansh Asati | Security upgrades (Next.js 15.1.12 for CVE-2025-66478, zod 3.25.76), Vercel deployment guide |
| 0.4 | 2026-11-27 | Deepansh Asati | `/api/health` diagnostic endpoint, PostgreSQL schema variant, tested Vercel deploy recipe |
| 1.0 | 2026-11-28 | Deepansh Asati | This comprehensive project report |

**How to read this report:** every technical term is explained in plain language the first time it appears. Diagrams are drawn inline in a systematic (text-based) format so they render in any viewer. Code snippets are short and commented.

<div class="page-break"></div>

## Table of Contents

1. Executive Summary
2. Introduction
   2.1 Background
   2.2 Problem Statement
   2.3 Objectives
   2.4 Scope of the Project
   2.5 Glossary of Terms
3. Requirements Analysis
   3.1 Existing System vs Proposed System
   3.2 Feasibility Study
   3.3 Functional Requirements
   3.4 Non-Functional Requirements
   3.5 Actors and Use Cases
4. System Design
   4.1 System Architecture (context, layered, component, deployment diagrams)
   4.2 Data Design (ER diagram + data dictionary for all 14 tables)
   4.3 Process Design (DFD Level 0 & 1, sequence diagrams, state machine)
5. UI/UX Design
   5.1 Design Principles
   5.2 Page Inventory and Navigation Map
   5.3 Wireframe Sketches
6. Implementation
   6.1 Technology Stack
   6.2 Project Structure
   6.3 Module-by-Module Explanation (with code)
   6.4 The Ranking Engine — Deep Dive (methodology, weights, fairness)
   6.5 Resume Upload & Parsing Pipeline
7. Security
8. Testing
9. Deployment (Local + Vercel)
10. Results and Screenshots of Verification
11. Limitations and Future Work
12. Conclusion
13. References
Appendix A — Full API route list
Appendix B — Environment variables
Appendix C — Demo accounts
Appendix D — File inventory and line counts

<div class="page-break"></div>

# 1. Executive Summary

**HireRank** is a full-stack web platform that helps companies hire faster and helps candidates understand exactly how well they match a job. When a candidate applies, HireRank does not just store the application — it **scores the resume against the job description** and shows a transparent breakdown: which required skills matched, which are missing, and the exact lines of the resume that prove each match.

The platform has two sides:

- **Candidates** can browse jobs, see a live "match %" before applying, upload PDF/DOCX resumes (which are parsed automatically), apply in one click, and track every application with its score, evidence and status history.
- **HR / recruiters** can post jobs, see every applicant ranked by score, filter and compare candidates, move them through a hiring pipeline, leave notes, and export reports as CSV.

The scoring engine is **explainable and fair by design**: it is a deterministic, rule-based engine (`rule-based-v1`) that only looks at skills, experience, role-relevant keywords and project evidence. It never scores on name, photo, age, gender, nationality or any other personal characteristic. An optional local AI model (Ollama) can be plugged in, but the app works fully with **zero external API dependencies**.

**Key numbers:**

| Metric | Value |
|---|---|
| Application code (`src/`) | ≈ 10,000 lines (TypeScript/TSX) |
| Tests | ≈ 1,100 lines, 72 test cases, all passing |
| Total incl. schema & scripts | ≈ 12,500 lines |
| Pages (routes) | 31 |
| API routes | 11 |
| Reusable components | 32 |
| Database tables (Prisma models) | 14 |
| Git commits | 6 |

**Verification performed:** TypeScript type-check clean, 72/72 automated tests pass, production build (`next build`) succeeds, and live HTTP smoke tests against the dev server confirmed auth redirects (307), rate limiting (429 on the 11th request), register/login/logout, resume upload → parse → COMPLETED, resume download permissions (200/401/403), all pages returning 200, CSV exports, and cross-company access blocked (404).

<div class="page-break"></div>

# 2. Introduction

## 2.1 Background

Hiring today is slow and opaque. Recruiters receive hundreds of resumes per opening and must read them manually. Candidates, on the other hand, rarely know *why* they were rejected — a job application usually disappears into a black box.

At the same time, "AI hiring tools" often work as black boxes themselves: they give a score but cannot explain it, and some have been criticized for encoding bias. There is a need for a tool that is **fast, transparent and fair** — one that ranks resumes but always shows its work.

HireRank was built to fill exactly this gap.

## 2.2 Problem Statement

1. **For recruiters:** reviewing large numbers of resumes manually is slow and inconsistent; there is no quick, objective first-pass ranking.
2. **For candidates:** there is no feedback loop — applicants never learn which skills they are missing for a role.
3. **For both:** existing tools either hide their scoring logic or depend on paid external AI APIs, making them hard to trust, audit or run offline.

## 2.3 Objectives

1. Build a secure, role-based web platform where candidates apply and HR manages hiring.
2. Automatically parse uploaded resumes (PDF/DOCX) into structured data.
3. Score every application against the job with an **explainable** engine that shows matched/missing skills and evidence snippets.
4. Make the score fair: base it only on job-relevant evidence, never on personal characteristics.
5. Provide analytics, pipeline management and CSV exports for recruiters.
6. Keep the whole system runnable with **no paid external API** (local, deterministic engine; optional Ollama).
7. Make deployment easy (local dev + one-command Vercel deployment with a health check endpoint).

## 2.4 Scope of the Project

**In scope:** candidate & HR registration/login, job posting and browsing, resume upload/parse/correct, application submission with automatic scoring, score breakdown + evidence viewing, application status pipeline, notes, notifications, saved jobs, analytics with charts, CSV exports, company-scoped data isolation, rate limiting, audit logging, testing, deployment docs.

**Out of scope (future work):** video interviews, paid LLM integration by default, multi-language UI, mobile native apps, SSO/OAuth providers.

## 2.5 Glossary of Terms

| Term | Plain meaning |
|---|---|
| **ATS** | Applicant Tracking System — software recruiters use to manage hiring. |
| **Resume parsing** | Automatically reading a resume file and extracting structured fields (skills, experience, education…). |
| **Explainable scoring** | A score that comes with the reasons and evidence behind it. |
| **JWT** | JSON Web Token — a signed, tamper-proof token used to keep a user logged in. |
| **Prisma** | A database toolkit (ORM) that lets us define tables in a schema file and query them with typed TypeScript code. |
| **Middleware** | Code that runs before every request — used here to guard pages by role. |
| **Rate limiting** | Limiting how many requests one IP can make (stops brute-force attacks). |
| **Magic bytes** | The first bytes of a file that identify its real type (e.g. `%PDF`), used to verify uploads. |
| **CSV** | Comma-separated values — a plain-text spreadsheet format used for exports. |
| **DFD / ER diagram** | Data Flow Diagram / Entity-Relationship diagram — standard ways to draw how data moves and how tables relate. |

---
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
<div class="page-break"></div>

# 4. System Design

## 4.1 System Architecture

### 4.1.1 Context Diagram (Level 0 — the system as a whole)

```
                 ┌──────────────┐        ┌──────────────┐
                 │  Candidate   │        │     HR       │
                 └──────┬───────┘        └──────┬───────┘
                        │  browse/apply             │  manage hiring
                        │  upload resume            │  post jobs
                        ▼                           ▼
              ┌────────��──────────────────────────────────┐
              │              HIRERANK  (system)           │
              │   auth · jobs · resumes · scoring ·       │
              │   pipeline · analytics · notifications    │
              └───────────────┬───────────────────────────┘
                              │ reads/writes
              ┌───────────────┼───────────────┬────────────────┐
              ▼               ▼               ▼                ▼
        ┌──────────┐   ┌──────────┐   ┌───────────┐   ┌──────────────┐
        │ Database │   │ File     │   │ Optional  │   │ (deployment) │
        │(SQLite/  │   │ storage  │   │ Ollama    │   │  Vercel      │
        │Postgres) │   │(resumes) │   │ local LLM │   │  / local dev │
        └──────────┘   └──────────┘   └───────────┘   └──────────────┘
```

### 4.1.2 Layered Architecture

```
┌────────────────────────────────────────────────────────────┐
│  PRESENTATION LAYER   src/app/**/page.tsx, src/components/** │  ← React UI (server + client components)
├────────────────────────────────────────────────────────────┤
│  ROUTING / GUARD      src/middleware.ts (JWT + role check)  │  ← every request passes here first
│  API LAYER            src/app/api/**/route.ts (11 routes)  │  ← HTTP endpoints (auth, resumes, exports, health)
│  SERVER ACTIONS       src/actions/*.ts                      │  ← form submissions from the UI
├────────────────────────────────────────────────────────────┤
│  BUSINESS LOGIC       src/services/** (auth, jobs,          │  ← the "brain": ranking engine, parsing,
│                       applications, analytics, audit…)      │    notifications, recommendations
├────────────────────────────────────────────────────────────┤
│  CROSS-CUTTING LIBS   src/lib/** (auth/session, password,   │  ← JWT sessions, bcrypt, Zod schemas,
│                       validation, security/rate-limit,      │    rate limit, CSV escaping, file storage,
│                       storage/files, types, utils)          │    shared types
├────────────────────────────────────────────────────────────┤
│  DATA LAYER           prisma/schema.prisma +               │  ← 14 models; SQLite locally,
│                       src/lib/db/prisma.ts                 │    PostgreSQL on Vercel
└────────────────────────────────────────────────────────────┘
```

**Why this layering?** Each layer only talks to the one below it. The UI never queries the database directly; business rules live in `services/` so they can be unit-tested without a browser; security helpers live in `lib/` so they are reused everywhere.

### 4.1.3 Component / Module Diagram

```
                 ┌──────────────── UI (Next.js App Router) ────────────────┐
                 │  (public) landing/about/privacy/terms · auth pages ·     │
                 │  candidate/* (10 pages) · hr/* (13 pages) · components/  │
                 └───────────────┬─────────────────────────────────────────┘
                                 │ calls
        ┌────────────────────────┼─────────────────────────────┐
        ▼                        ▼                             ▼
┌───────────────┐      ┌───────────────┐             ┌───────────────┐
│ API routes    │      │ Server actions│             │ middleware    │
│ (11 REST      │      │ (forms:       │             │ (JWT guard)   │
│  endpoints)   │      │  account,     │             └───────────────┘
└───────┬───────┘      │  candidate,   │
        │              │  hr, notifs)  │
        └──────────────┼───────────────┘
                       ▼
        ┌─────────────────────────────────────────────┐
        │ SERVICES: auth · jobs+recommendations ·     │
        │ applications · ranking/engine (+skills,    │
        │ optional ollama provider) · resume         │
        │ (extract→parse) · analytics · audit ·       │
        │ notifications                               │
        └───────────────────────┬─────────────────────┘
                                ▼
              ┌──────────────────────────────┐
              │  Prisma Client  →  Database  │
              │  + file storage (resumes)    │
              └──────────────────────────────┘
```

### 4.1.4 Deployment Diagram

```
DEVELOPMENT (local)                          PRODUCTION (Vercel)
┌──────────────────────┐                     ┌──────────────────────────┐
│ Browser              │                     │ Browser                  │
└──────────┬───────────┘                     └────────────┬─────────────┘
           │ HTTPS localhost:3000                         │ HTTPS hirerank-4.vercel.app
           ▼                                              ▼
┌──────────────────────┐                     ┌──────────────────────────┐
│ Next.js dev server   │                     │ Vercel edge → Next.js    │
│  · SQLite dev.db     │                     │  · PostgreSQL (Neon/…)   │
│  · resumes in ./storage│                    │  · resumes in /tmp/resumes│
└──────────────────────┘                     │  · env vars in Vercel    │
                                             │  · /api/health for checks│
                                             └──────────────────────────┘
```

## 4.2 Data Design

### 4.2.1 ER Diagram (all 14 tables)

```
┌────────────┐1     1┌──────────────────┐1      *┌───────────┐
│   User     │◄───────┤ CandidateProfile │◄───────┤  Resume   │
│ id (PK)    │        │ userId (UQ, FK)  │        │ candidateId│
│ email (UQ) │        │ skills (JSON)    │        │ storagePath│
│ passwordHash│       │ experience/edu/  │        │ parsedData │
│ role       │        │ projects (JSON)  │        │ parsingStatus│
└────┬───────┘        │ preferences(JSON)│        └─────┬─────┘
     │1               └────────┬─────────┘              │*
     │                         │1                         │
     │      ┌──────────┐      │* ┌────────────┐ 1     *┌──┴──────────┐
     └──────┤ HRProfile├──┐    └─┤ Application├◄───────┤ ApplicationScore│
            │ userId(UQ)│ │      │ jobId (FK) │        │ applicationId(UQ)│
            │ companyId │ │      │ candidateId│        │ overallScore │
            └────┬──────┘ │      │ resumeId   │        │ breakdown(JSON)│
                 │*       │      │ status     │◄──┐    │ matched/missing│
┌────────────┐1  │  ┌────┴────┐ │ @@unique(jobId,│  │    │ evidence(JSON) │
│  Company   │◄──┘  │   Job   │◄┘  candidateId)│  │    │ confidence     │
│ name (UQ)  │      │ companyId│               │  │    └───────────────┘
└────────────┘      │ status  │◄────────────┐   │  │  ┌──────────────────┐
                    │ skills(JSON)        │   │  └──┤ ApplicationStatus│
                    └────────┬────────────┘   │     │ History          │
                             │*               │     └──────────────────┘
                    ┌────────┴────────┐  ┌────┴────┐
                    │ SavedJob        │  │ CandidateNote │
                    │ @@unique(cand,  │  │ authorId    │
                    │  job)           │  └─────────────┘
                    └─────────────────┘

┌────────────┐     ┌───────────┐     ┌────────────┐
│ Notification│    │ Interview │     │  AuditLog  │
│ userId (FK) │    │ applicationId│   │ actorId(FK)│
│ read        │    │ scheduledAt│    │ action     │
└────────────┘     │ status    │     │ entityType │
                   └───────────┘     └────────────┘
```

*(PK = primary key, UQ = unique, FK = foreign key. `1 ── *` means one-to-many.)*

### 4.2.2 Data Dictionary (table by table)

| # | Table | Purpose | Key fields |
|---|---|---|---|
| 1 | **User** | Login account for both roles | `email` unique, `passwordHash`, `role` ("CANDIDATE"/"HR") |
| 2 | **Company** | The hiring organization | `name` unique, profile fields (website, industry, size…) |
| 3 | **CandidateProfile** | Candidate's rich profile | JSON arrays: skills, experience, education, projects, certifications, languages, achievements + job preferences |
| 4 | **HRProfile** | Links an HR user to their company | `userId` unique, `companyId` FK |
| 5 | **Resume** | An uploaded resume file | `storagePath` (never exposed publicly), `fileType`, `extractedText`, `parsedData`, `parsingStatus` (PENDING/COMPLETED/FAILED), `isDefault` |
| 6 | **Job** | A job posting | title, description, required/preferred skills (JSON), employmentType, workplaceType, experienceLevel, salary range, `status` (DRAFT/PUBLISHED/CLOSED), indexes on companyId/status/createdAt |
| 7 | **Application** | A candidate's application to a job | `@@unique(jobId, candidateId)` — one application per job; `status` (7 values); FKs to job, candidate, resume |
| 8 | **ApplicationScore** | The explainable score of one application | `overallScore`, `breakdown` (JSON), matched/missing skills, `evidence`, `confidence` (HIGH/MEDIUM/LOW), `method`, `methodologyVersion` |
| 9 | **CandidateNote** | HR note on an application | content, authorId |
| 10 | **SavedJob** | Candidate's bookmarked job | `@@unique(candidateId, jobId)` |
| 11 | **Notification** | In-app notification | type (INFO/APPLICATION/STATUS/JOB/SYSTEM), `read` flag, optional link |
| 12 | **ApplicationStatusHistory** | Audit trail of status changes | previousStatus, newStatus, changedById, note |
| 13 | **Interview** | Scheduled interview | scheduledAt, locationOrLink, feedback, status (SCHEDULED/COMPLETED/CANCELLED) |
| 14 | **AuditLog** | System-wide action log | actorId, action, entityType/entityId, metadata JSON |

**Design notes:** SQLite has no enum or list types, so status/type fields are Strings validated by Zod + TypeScript unions, and lists are stored as JSON. Cascade deletes keep the DB clean (deleting a candidate removes their resumes/applications). The same models are reused for PostgreSQL on Vercel via `prisma/schema.postgres.prisma`.

## 4.3 Process Design

### 4.3.1 DFD Level 0 (context flow)

```
        Candidate ──(credentials, resume, application)──► ┌─────────┐
                                                         │ HireRank│──► Database
        HR ──(job posting, status changes, notes)──────► │ system  │──► File storage
                                                         └────┬────┘
                                                              │ (score, status, notifications)
                                                              ▼
                                                        Candidate / HR
```

### 4.3.2 DFD Level 1 (main processes)

```
 Candidate ──►(1.0 Authenticate)──► validates vs User table ──► session cookie
 Candidate ──►(2.0 Manage resumes)──► 2.1 store file ──► File storage
                                   └──► 2.2 extract text ─► 2.3 parse ──► Resume.parsedData
 Candidate ──►(3.0 Apply)──────────► 3.1 create Application ──┐
                                   └──► 3.2 score (engine) ──┴──► ApplicationScore
 HR ────────►(4.0 Manage jobs)─────► Job table
 HR ────────►(5.0 Review & rank)───► reads Application+Score ──► ranked list
 HR ────────►(6.0 Pipeline & notes)► status history, notes, notifications
 All ───────►(7.0 Audit)───────────► AuditLog
```

### 4.3.3 Sequence Diagram — Login

```
Browser          API route            services/auth         DB            session lib
  │  POST /api/auth/candidate/login  │                    │              │
  │──────────────────────────────────►│                    │              │
  │                                   │── find user by email ─►│              │
  │                                   │◄───────────────────────│              │
  │                                   │── bcrypt.compare(password, hash)         │
  │                                   │── sign JWT (HS256, SESSION_SECRET) ─────►│
  │◄── 200 + Set-Cookie: hirerank_session (httpOnly) ────────│              │
```

### 4.3.4 Sequence Diagram — Apply & auto-score

```
Candidate UI      actions/candidate      services/applications     ranking/engine      DB
     │  click "Apply" │                     │                       │              │
     │───────────────►│                     │                       │              │
     │                │── create Application (status=APPLIED) ─────────────────►│
     │                │── rankResume(resumeText, parsed, job) ─────────────────►│
     │                │◄── overallScore + breakdown + evidence ─────────────────│
     │                │── save ApplicationScore ────────────────────────────────►│
     │                │── notify HR users ─────────────────────────────────────►│
     │◄── application page with score breakdown ─│                       │              │
```

### 4.3.5 Sequence Diagram — Resume upload & parse

```
UI   upload route   storage/files   extraction (pdfjs/mammoth)   parser        DB
 │  multipart file   │               │                            │            │
 │──────────────────►│               │                            │            │
 │                   │── magic-byte + size check (≤5MB, pdf/docx)         │            │
 │                   │── store under random name in RESUME_STORAGE_DIR ──►│            │
 │                   │── extract text (pdfjs-dist / mammoth) ─────────────►│            │
 │                   │── parseResumeText(text) ───────────────────────────►│            │
 │                   │── save Resume row: status PENDING→COMPLETED, parsedData JSON ─►│
 │◄── resume list with parsed preview ─│                            │            │
```

### 4.3.6 State Machine — Application lifecycle

```
                 apply
   ┌──────┐ ─────────────► ┌──────────┐
   │ (new)│                │ APPLIED  │◄────────────────┐
   └──────┘                └────┬─────┘                 │
                                │ HR moves to review      │ withdraw
                                ▼                         │
                          ┌──────────────┐               │
                          │ UNDER_REVIEW │               │
                          └────┬─────────┘               │
                               │ shortlist               │
                               ▼                         │
                         ┌────────────┐                │
                         │SHORTLISTED │────────────────┘
                         └────┬───────┘   withdraw (allowed until INTERVIEW)
                              │ schedule interview
                              ▼
                        ┌──────────┐      hire      ┌────────┐
                        │INTERVIEW │───────────────►│ HIRED  │ (terminal)
                        └────┬─────┘                └────────┘
                             │ reject
                             ▼
                        ┌──────────┐   withdraw     ┌───────────┐
                        │ REJECTED │◄───────────────│ WITHDRAWN │ (terminal)
                        └──────────┘                └───────────┘
```

Every arrow is recorded in `ApplicationStatusHistory` with the actor and an optional note. WITHDRAWN applications are retained (audit policy) and cannot be resubmitted for the same job (enforced by the `@@unique([jobId, candidateId])` constraint).

---
<div class="page-break"></div>

# 5. UI/UX Design

## 5.1 Design Principles

1. **Clarity first** — every screen answers one question ("what do I do next?") and shows it above the fold.
2. **Consistent design system** — a small set of reusable components (Button, Card, Input, Select, Badge, Progress, Table-like lists…) styled with Tailwind CSS utility classes, so every page looks and behaves the same.
3. **Feedback everywhere** — actions show toast notifications (via `sonner`), loading states use skeletons, and forms show inline validation errors from Zod schemas.
4. **Role-based shells** — candidates and HR each get their own sidebar/top navigation (`app-shell.tsx`) so nobody sees irrelevant links.
5. **Theme support** — light/dark mode toggle (`theme-provider.tsx` + `theme-toggle.tsx`).
6. **Mobile-friendly** — responsive Tailwind layout (grid/flex collapse on small screens).

## 5.2 Page Inventory and Navigation Map

```
PUBLIC (no login)
  /                     landing page (hero, features, CTA)
  /about  /privacy  /terms
  /auth/candidate/login · /auth/candidate/register
  /auth/hr/login      · /auth/hr/register

CANDIDATE (login required, role=CANDIDATE)          nav: Dashboard · Jobs · Applications · Resumes · Saved · Notifications · Profile · Settings
  /candidate/dashboard          overview: match stats, recent applications, notifications
  /candidate/jobs               searchable job list with live match % per job
  /candidate/jobs/[jobId]       job detail + "Apply" dialog (resume picker + cover letter)
  /candidate/applications       my applications table (status, score, date) + CSV export
  /candidate/applications/[id]  score breakdown bars, evidence snippets, status history, withdraw
  /candidate/resumes            upload (drag & drop), parsed preview, corrections, set default
  /candidate/saved-jobs         bookmarked jobs
  /candidate/profile            edit parsed profile (skills, experience, education, projects…)
  /candidate/notifications      in-app inbox
  /candidate/settings           account settings

HR (login required, role=HR, company-scoped)         nav: Dashboard · Jobs · Pipeline · Analytics · Company · Notifications · Settings
  /hr/dashboard                 KPIs: open jobs, applicants, avg score, hires
  /hr/jobs · /hr/jobs/new · /hr/jobs/[jobId] · /hr/jobs/[jobId]/edit
  /hr/jobs/[jobId]/applicants   ranked applicants table (filter/search/compare/shortlist) + CSV export
  /hr/candidates/[applicationId] candidate detail: parsed resume, evidence, notes, status actions
  /hr/pipeline                  kanban board of applications by status
  /hr/compare                   side-by-side candidate comparison
  /hr/analytics                 charts (recharts): applications over time, score distribution, status funnel + CSV export
  /hr/company                   company profile form
  /hr/notifications · /hr/settings
```

## 5.3 Wireframe Sketches (text form)

**Candidate job list:**
```
┌─────────────────────────────────────────────────────┐
│ [🔍 search………] [type ▾] [workplace ▾] [level ▾]    │
├─────────────────────────────────────────────────────┤
│ Senior Frontend Engineer        Technova   REMOTE   │
│ Match ██████████████░░ 82%      $120k–150k  [Apply] │
├─────────────────────────────────────────────────────┤
│ Backend Engineer                CloudPeak  HYBRID  │
│ Match ██████████░░░░░░ 64%      $110k–140k  [Apply] │
└─────────────────────────────────────────────────────┘
```

**Application detail (score breakdown):**
```
┌─────────────────────────────────────────────────────┐
│ Application #42 — Senior Frontend Engineer          │
│ Overall score  82 / 100   Confidence: HIGH          │
│ Required skills   ████████████████░░  35/40         │
│ Preferred skills  ██████████░░░░░░  14/20          │
│ Experience        ██████████████░░░  12/15         │
│ Role relevance    ████████████████░  18/20         │
│ Projects          ██████████░░░░░░░   4/5          │
│ Matched: TypeScript, React, Node.js …               │
│ Missing: GraphQL                                    │
│ Evidence: “Built React dashboard …” (resume line 12)│
│ Status: SHORTLISTED   [Withdraw]                    │
└─────────────────────────────────────────────────────┘
```

**HR applicants table:**
```
┌─────────────────────────────────────────────────────┐
│ Applicants (24)  [search] [status ▾] [min score]   │
│ [Export CSV]                                        │
├──────┬───────────┬───────┬────────────┬───────────┤
│ ☑    │ Name      │ Score │ Status     │ Actions   │
├──────┼───────────┼───────┼────────────┼───────────┤
│ ☑    │ Alice A.  │  92   │ SHORTLISTED│ [view]…   │
│ ☐    │ Bob B.    │  74   │ UNDER_REVIEW│[view]…   │
└──────┴───────────┴───────┴────────────┴───────────┘
```

**Pipeline board:**
```
┌──────────┬────────────┬────────────┬─────────┬────────┐
│ APPLIED  │UNDER_REVIEW│ SHORTLISTED│INTERVIEW│ HIRED  │
│ ┌──────┐ │ ┌──────┐   │ ┌──────┐   │ ┌─────┐ │ ┌────┐ │
│ │ Bob  │ │ │ …    │   │ │ Alice│   │ │ …   │ │ │ …  │ │
│ │ 74   │ │ │      │   │ │ 92   │   │ │     │ │ │    │ │
│ └──────┘ │ └──────┘   │ └──────┘   │ └─────┘ │ └────┘ │
└──────────┴────────────┴────────────┴─────────┴────────┘
```

---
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
