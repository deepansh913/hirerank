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
