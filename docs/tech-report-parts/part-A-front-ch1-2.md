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
