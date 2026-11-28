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
