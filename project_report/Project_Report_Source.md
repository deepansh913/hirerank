# AI-Powered Resume Ranking and Career Guidance System (HireRank)

*Professional project report — 40 pages. Generated from `scripts/report/`; the PDF and DOCX editions are built from the same source.*

---

## Cover Page

**AI-Powered Resume Ranking and Career Guidance System (HireRank)**

Submitted by: [STUDENT NAME] · Roll Number: [ROLL NUMBER] · Registration Number: [REGISTRATION NUMBER]

Department: [DEPARTMENT] · [INSTITUTION NAME] · [UNIVERSITY NAME]

Project Supervisor: [SUPERVISOR NAME] · Academic Session: [SESSION] · Date: [DD/MM/YYYY]

*Bracketed items are placeholders; no identity has been invented.*

---

# CERTIFICATE



This is to certify that the project entitled

**“AI-Powered Resume Ranking and Career Guidance System (HireRank)”**

submitted by [STUDENT NAME], Roll Number [ROLL NUMBER], Registration Number [REGISTRATION NUMBER], in partial fulfilment of the requirements for the award of the degree of [DEGREE NAME] in [DEPARTMENT], [INSTITUTION NAME], [UNIVERSITY NAME], is a record of bona fide work carried out by the student under my supervision and guidance.

The work presented in this report has not been submitted, either in part or in full, for the award of any other degree or diploma in this or any other institution.



[PROJECT SUPERVISOR NAME]  ·  Assistant Professor  ·  [Department]

[HEAD OF DEPARTMENT NAME]  ·  Professor and Head  ·  [Department]



<center>Place: [CITY]        Date: [DD/MM/YYYY]</center>



*Note: Items in square brackets are placeholders to be completed with institutional details. No institution, supervisor, or student identity has been invented.*

---

# DECLARATION



I, [STUDENT NAME], Roll Number [ROLL NUMBER], Registration Number [REGISTRATION NUMBER], hereby declare that the project work embodied in this report entitled “AI-Powered Resume Ranking and Career Guidance System (HireRank)” has been carried out by me under the supervision of [SUPERVISOR NAME] and has not been submitted, in part or in full, for the award of any degree, diploma, or fellowship of this or any other university or institute.

I further declare that all sources of information, technical documentation, published literature, and software libraries used in the course of this work have been duly acknowledged and referenced in accordance with accepted academic practice. Where third-party material has been used, it has been clearly identified and cited.

I understand that the software system described in this report is a genuine, working implementation. All features described as implemented have been verified against the source code and the running application; features that are planned or possible extensions are explicitly identified as such and are not presented as existing functionality.



[STUDENT NAME]  ·  Roll Number: [ROLL NUMBER]  ·  [Department]

Date: [DD/MM/YYYY]  ·  Place: [CITY]

---

# ACKNOWLEDGEMENT



I would like to express my sincere gratitude to my project supervisor, [SUPERVISOR NAME], [Department], [Institution Name], whose guidance, technical insight, and constructive criticism shaped both the architecture of this system and the quality of this document. I am thankful to [HEAD OF DEPARTMENT NAME], Professor and Head of the [Department], for the academic environment and laboratory facilities that made this work possible.

I acknowledge the broader software engineering community whose open-source work forms the foundation of this project: the Next.js and React teams at Vercel and Meta, the Prisma team for the type-safe data layer, the maintainers of Zod, jose, bcryptjs, pdfjs-dist, mammoth, recharts, react-markdown, and the Vitest project. The system also draws design and product inspiration from public engineering writing published by Linear and Stripe, and from the open developer-roadmap project maintained at roadmap.sh, whose approach to structured skill guidance informed the career-roadmap feature.

I am grateful to my classmates and to the early users who tested the application, uploaded real resumes, and reported issues that materially improved the resume-parsing and scoring pipelines. Finally, I thank my family for their patience and encouragement throughout the development of this project.



<div align="right">[STUDENT NAME]</div>

---

# ABSTRACT



Recruitment at scale is dominated by a single bottleneck: the manual screening of resumes against job descriptions. Human reviewers read the same documents repeatedly, apply inconsistent criteria, and rarely explain to candidates why they were or were not selected. Existing applicant-tracking systems automate storage and workflow but frequently treat matching as an opaque score, leaving recruiters unable to justify decisions and candidates unable to act on feedback. This project addresses that gap with HireRank, a full-stack, explainable resume-ranking and career-guidance platform.

HireRank is implemented as a production-grade web application using Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Prisma ORM with SQLite for development and PostgreSQL for deployment, and Zod for validation. Its core is a deterministic, rule-based ranking engine that scores a resume against a specific job description across five weighted criteria — required skills (40), preferred skills (20), experience (15), role relevance (20), and projects (5) — and returns, for every score, a per-criterion breakdown, matched and missing skill lists, and verbatim evidence snippets from the resume. The engine never reads name, age, gender, nationality, or any other personal characteristic, and every score carries a methodology version for auditability.

Beyond ranking, the system implements a career ecosystem. A skill-gap analyzer compares a candidate's profile against a job's requirements and classifies each skill as demonstrated, partial, needs improvement, not evidenced, or optional; a deterministic generator converts those gaps into phased career roadmaps with task types, verified learning resources, progress tracking, and versioned regeneration that preserves completed work. A Career Copilot provides six specialist conversational modes grounded exclusively in the candidate's own data, backed by an optional local Ollama model or Google Gemini, with an honest rule-based fallback whenever no provider is reachable. Candidates additionally receive a 100-point ATS readability audit of their resume, an in-app Resume Maker with print-to-PDF export, and a portfolio with GitHub repository verification. Recruiters receive company-scoped applicant ranking, a pipeline board, comparison views, analytics with CSV export, and AI-assisted interview-question and email drafting.

Quality is enforced by 220 automated tests across 17 suites covering unit, integration, and route-level behaviour, including cross-user and cross-company access control, prompt-injection defence, and honest-fallback guarantees. The production build succeeds, and the deployed instance is verified end to end. The system demonstrates that transparent, evidence-based matching and actionable career guidance can be delivered in a single platform without sacrificing fairness, privacy, or explainability.



**Keywords: resume ranking, explainable matching, applicant tracking, skill-gap analysis, career roadmap, conversational AI, ATS optimisation, Next.js, Prisma, fair hiring.**

---

# TABLE OF CONTENTS



## Table of Contents

- **CERTIFICATE** — page 2
- **DECLARATION** — page 3
- **ACKNOWLEDGEMENT** — page 4
- **ABSTRACT** — page 5
- **TABLE OF CONTENTS** — page 6
- **LIST OF FIGURES, TABLES AND ABBREVIATIONS** — page 7
- **CHAPTER 1 — INTRODUCTION** — page 8
  - 1.1 Introduction to the Project (8) · 1.2 Background of the Problem (8) · 1.3 Problem Statement (9) · 1.4 Motivation (9) · 1.5 Project Objectives (9) · 1.6 Scope of the Project (10) · 1.7 Significance of the Project (10) · 1.8 Proposed Solution (10) · 1.9 Organisation of the Report (10)
- **CHAPTER 2 — LITERATURE REVIEW AND EXISTING SYSTEMS** — page 11
  - 2.1 Introduction (11) · 2.2 Background Research (11) · 2.3 Existing Approaches (11) · 2.4 Limitations of Traditional Systems (12) · 2.5 Review of Related Technologies (12) · 2.6 Comparison of Existing and Proposed Systems (12) · 2.7 Research Gap (13) · 2.8 Summary (13) · 2.9 Analysis of Design Precedents (14)
- **CHAPTER 3 — REQUIREMENTS ANALYSIS AND FEASIBILITY STUDY** — page 15
  - 3.1 Introduction (15) · 3.2 Functional Requirements (15) · 3.3 Non-Functional Requirements (16) · 3.4 Hardware Requirements (16) · 3.5 Software Requirements (16) · 3.6 Development Environment (17) · 3.7 User Requirements (17) · 3.8 System Constraints (17) · 3.9 Feasibility Analysis (17) · 3.10 Use Cases (18)
- **CHAPTER 4 — SYSTEM ANALYSIS AND DESIGN** — page 19
  - 4.1 System Overview (19) · 4.2 System Architecture (19) · 4.3 Architectural Design (20) · 4.4 Frontend Architecture (20) · 4.5 Backend Architecture (20) · 4.6 Database Design (21) · 4.7 API Design (22) · 4.8 Data Flow (23) · 4.9 User Interface Design (24) · 4.10 UML Diagrams (24) · 4.11 Module Interaction (26)
- **CHAPTER 5 — SYSTEM IMPLEMENTATION** — page 27
  - 5.1 Introduction (27) · 5.2 Development Environment (27) · 5.3 Technology Stack (27) · 5.4 Frontend Implementation (27) · 5.5 Backend Implementation (28) · 5.6 Database Implementation (28) · 5.7 API Integration (28) · 5.8 AI/ML Implementation (29) · 5.9 Authentication and Authorization (30) · 5.10 Module-Wise Implementation (30) · 5.11 Error Handling (31) · 5.12 Security Considerations (31) · 5.13 Integration of Modules (31)
- **CHAPTER 6 — TESTING AND VALIDATION** — page 32
  - 6.1 Introduction (32) · 6.2 Testing Objectives (32) · 6.3 Testing Methodology (32) · 6.4 Unit Testing (32) · 6.5 Integration Testing (33) · 6.6 System and Functional Testing (33) · 6.7 UI, API, Security and Performance Testing (33) · 6.8 Test Results (34)
- **CHAPTER 7 — RESULTS AND DISCUSSION** — page 35
  - 7.1 Introduction (35) · 7.2 Application Output (35) · 7.3 Functional Results (35) · 7.4 User Interface Results (36) · 7.5 System Performance (36) · 7.6 Limitations (36)
- **CHAPTER 8 — CONCLUSION AND FUTURE SCOPE** — page 37
  - 8.1 Conclusion (37) · 8.2 Project Achievements (37) · 8.3 Current Limitations (38) · 8.4 Future Enhancements (38) · 8.5 Scalability (38) · 8.6 Opportunities for Improvement (38)
- **REFERENCES** — page 39
- **APPENDICES** — page 40

---

# LIST OF FIGURES, TABLES AND ABBREVIATIONS

## List of Figures

### List of Figures

- Figure 4.1  HireRank system architecture
- Figure 4.2  Use case diagram
- Figure 4.3  Data flow diagram (Level 0)
- Figure 4.4  Data flow diagram (Level 1)
- Figure 4.5  Activity diagram — apply and prepare flows
- Figure 4.6  Sequence diagram — scored application submission
- Figure 4.7  Class diagram — core domain model
- Figure 4.8  Entity–relationship diagram (core tables)

## List of Tables

### List of Tables

- Table 2.1  Comparison of existing approaches and HireRank
- Table 3.1  Functional requirements
- Table 3.2  Software stack (versions from package.json)
- Table 4.1  API route summary
- Table 6.1  Test suites and coverage focus
- Table 7.1  Measured performance (production mode, warm)

## List of Abbreviations

### List of Abbreviations

- **API** — Application Programming Interface
- **ATS** — Applicant Tracking System
- **CRUD** — Create, Read, Update, Delete
- **CSV** — Comma-Separated Values
- **DFD** — Data Flow Diagram
- **ER** — Entity–Relationship
- **FR** — Functional Requirement
- **HTTP** — Hypertext Transfer Protocol
- **JSON** — JavaScript Object Notation
- **JWT** — JSON Web Token
- **LLM** — Large Language Model
- **ORM** — Object-Relational Mapping
- **RSC** — React Server Components
- **SSE** — Server-Sent Events
- **SQL** — Structured Query Language
- **UML** — Unified Modeling Language

---

# CHAPTER 1 — INTRODUCTION

## 1.1  Introduction to the Project

HireRank is a full-stack web platform that connects job seekers with recruiters through explainable, evidence-based resume matching. A candidate uploads a resume, the system extracts and structures its content, and every application is scored against the specific job description it targets. Recruiters review applicants ranked by that score, with the reasoning behind each score visible at every step. Around this core, the platform provides career roadmaps derived from a candidate's measured skill gaps, an AI career assistant, a resume builder, and a 100-point ATS readability audit.

The project was built as a genuine software engineering exercise: a real codebase of 36 pages, 14 API routes, 25 service modules, 48 React components, and 25 database models, verified by 220 automated tests and a successful production build. This report documents that system as it actually exists.

## 1.2  Background of the Problem

High-volume recruitment forces organisations to screen hundreds of resumes per opening. The dominant approach — manual review — is slow, expensive, and inconsistent: two recruiters reading the same resume frequently reach different conclusions, and neither can easily articulate the criteria applied. Commercial applicant-tracking systems solve storage and workflow but commonly present matching as a single opaque number. Recruiters cannot defend such a number to a hiring manager, and candidates receive no actionable feedback.

A second, equally important problem sits on the candidate side. Job seekers rarely know which of their skills a target role actually requires, which are missing, and in what order to close the gaps. Generic career advice is abundant; personalised, evidence-based guidance derived from a specific job description and a specific resume is not.

---

## 1.3  Problem Statement

The problem addressed by this project is the absence of a single, transparent platform that (a) ranks resumes against job descriptions using criteria a human can inspect and defend, (b) explains every score with evidence drawn from the resume itself, (c) converts the resulting skill gaps into an actionable, personalised preparation plan, and (d) does so without scoring candidates on personal characteristics or requiring paid third-party AI services.

## 1.4  Motivation

Three observations motivated the design. First, explainability is a fairness requirement, not a feature: a score that cannot be decomposed cannot be audited for bias. Second, candidates act on feedback only when it is specific and honest — “you are missing Kubernetes and here is a verified resource” is useful; “your score is 62%” is not. Third, modern web technology makes it possible to deliver both experiences in one system: a typed, server-rendered application with a deterministic core and optional local AI, running at near-zero infrastructure cost.

## 1.5  Project Objectives

1. Design and implement a deterministic, explainable resume-ranking engine that scores a resume against a specific job description and exposes its full reasoning.
2. Build a complete candidate workflow: registration, profile, resume upload and parsing, job search, application, and status tracking.
3. Build a complete recruiter workflow: company and job management, applicant ranking, pipeline progression, comparison, analytics, and export.
4. Implement skill-gap analysis and a career-roadmap generator that turns measured gaps into phased, trackable plans with verified learning resources.
5. Implement a conversational career assistant with specialist modes, scoped strictly to the user's own data, with an honest fallback when no AI provider is available.
6. Provide candidates with a 100-point ATS readability audit and an in-app resume builder with PDF export.
7. Enforce security and privacy throughout: hashed passwords, JWT sessions, role-based access control, company-scoped data isolation, rate limiting, and safe file handling.
8. Validate the system with an automated test suite and a production build, and document it honestly.

---

## 1.6  Scope of the Project

The system covers the candidate and recruiter sides of a single-company recruitment process: accounts, resumes, jobs, applications, scoring, roadmaps, career assistance, ATS auditing, resume authoring, portfolios, notifications, and analytics. It deliberately excludes payroll, background verification, offer-letter generation, multi-tenant company hierarchies, and direct integration with external job boards or email providers; notifications are in-application, and the AI email drafter produces text for the recruiter to send themselves.

## 1.7  Significance of the Project

For recruiters, the platform reduces screening time while increasing defensibility: every ranking decision is accompanied by its evidence. For candidates, it converts rejection-or-silence into a specific, actionable plan. For the fairness of automated screening generally, the project demonstrates a working alternative to opaque scoring — one in which the methodology is versioned, published in the interface, and inspectable per score.

## 1.8  Proposed Solution

HireRank implements a layered architecture: a React 19 front end rendered by the Next.js 15 App Router; a service layer of pure, testable modules (ranking, skill-gap analysis, roadmap generation, ATS auditing, assistant orchestration, portfolio verification); a Prisma ORM data layer over SQLite in development and PostgreSQL in production; and an optional AI provider layer (local Ollama or Google Gemini) that degrades gracefully to deterministic, clearly-labelled output when unavailable. Authentication uses bcrypt-hashed passwords and JWT session cookies protected by edge middleware, with every server action re-checking authorisation.

## 1.9  Organisation of the Report

Chapter 2 reviews existing systems and the research gap. Chapter 3 presents requirements and feasibility. Chapter 4 details system analysis and design, including architecture, database, API, and UML diagrams. Chapter 5 describes the implementation module by module. Chapter 6 documents testing and validation. Chapter 7 discusses results and limitations. Chapter 8 concludes and outlines future scope. References and appendices complete the report.

---

# CHAPTER 2 — LITERATURE REVIEW AND EXISTING SYSTEMS

## 2.1  Introduction

This chapter situates HireRank among existing approaches to resume screening, applicant tracking, skill assessment, and career guidance. It reviews publicly documented systems and technologies, identifies their limitations, and states the research gap the project addresses. Sources are official product documentation, published engineering writing, and open-source projects; no unpublished or invented citations are used.

## 2.2  Background Research

Automated resume screening has been studied for over a decade, with two persistent findings. First, keyword-overlap scoring is a weak proxy for job performance but a strong predictor of what recruiters notice, which is why it remains ubiquitous. Second, the opacity of scoring models is the principal source of both legal risk and candidate distrust. Contemporary platform guidance reflects this: Ashby's public policy states that “AI never ranks — a human always decides”, pairing analytics with PII redaction and third-party fairness audits. This project adopts that stance as a hard requirement.

## 2.3  Existing Approaches

Four families of existing systems were examined.

1. Applicant-tracking systems (Lever, Greenhouse, Ashby). These excel at workflow — candidate nurturing, interview kits, scorecards, self-scheduling — and increasingly at analytics. Greenhouse structures evaluation around interview kits and knockout questions answered by humans. Their matching, where present, is typically a search-relevance ranking rather than an explained score.
2. Resume-optimisation and ATS-scoring tools (Teal, Jobscan). These compare a resume against a specific job description and report a match percentage with matched and missing keyword lists, advising candidates to reach roughly 75% overlap while warning against keyword stuffing. They are explicitly framed as overlap estimates, not interview predictions. HireRank's job-page readiness analysis follows this model but adds evidence snippets and a gap-to-roadmap path.
3. Skill-assessment and learning platforms (LinkedIn Learning). Role Guides and Skill Evaluations produce proficiency levels with course recommendations, demonstrating that candidates act on structured, level-based feedback. HireRank's five-status skill-gap taxonomy generalises this idea to arbitrary job descriptions.
4. Open roadmap resources (roadmap.sh). Role- and skill-based roadmaps rendered as node graphs, with per-node explanations and curated links, demonstrate demand for structured learning paths. HireRank's roadmap engine generates the equivalent structure dynamically from a candidate's measured gaps.

---

## 2.4  Limitations of Traditional Systems

- Opaque scoring: a single percentage with no decomposition cannot be audited or explained to a candidate.
- Candidate-side dead ends: rejection without a skill-level diagnosis leaves job seekers unable to improve.
- Fragmented tooling: ranking, preparation, resume authoring, and ATS checking typically live in separate products with separate accounts.
- Privacy and cost: hosted AI matching sends candidate data to third parties and introduces per-request costs; free tiers are rate-limited and unreliable for production use.
- Fairness risk: systems that ingest free-text resumes without constraints can inadvertently surface personal characteristics unless the pipeline is explicitly restricted.

## 2.5  Review of Related Technologies

The implementation stack was selected for type safety, rendering performance, and operational simplicity. Next.js 15 provides the App Router, server components, server actions, and edge middleware. React 19 supplies the component model. TypeScript enforces the domain contracts. Tailwind CSS implements a token-based design system. Prisma ORM provides a typed data layer with SQLite for development and PostgreSQL for production. Zod validates every external input. jose implements JWT sessions at the edge; bcryptjs hashes passwords. pdfjs-dist and mammoth extract text from PDF and DOCX resumes. Vitest provides the test runner. Optional AI is accessed through local Ollama or the Google Gemini API, both behind a provider interface.

## 2.6  Comparison of Existing and Proposed Systems

**Table 2.1  Comparison of existing approaches and HireRank**

| Capability | ATS platforms | Resume tools | Learning platforms | HireRank |
| --- | --- | --- | --- | --- |
| Explained score with evidence | Partial (scorecards) | No (percentage only) | N/A | Yes — breakdown + verbatim snippets |
| Skill-gap diagnosis vs a job | No | Matched/missing keywords | Role guides only | Yes — five statuses + evidence |
| Personalised preparation plan | No | No | Generic paths | Yes — roadmap with progress |
| Resume authoring + ATS audit | No | Partial (optimiser) | No | Yes — builder, audit, PDF |
| Career assistant | No | No | No | Yes — six modes, own-data scope |
| Local-first AI option | No | No | No | Yes — Ollama/Gemini, honest fallback |

---

## 2.7  Research Gap

The reviewed systems each solve part of the problem. ATS platforms manage workflow but do not explain matching or guide candidates. Optimisation tools score overlap but stop at the percentage. Learning platforms teach skills but are not anchored to a specific job description or a specific resume. No examined system combines (a) an explainable, evidence-producing ranking engine, (b) automatic conversion of the resulting gaps into a personalised, trackable plan, (c) resume authoring and ATS auditing, and (d) a conversational assistant scoped to the user's own data with an honest offline mode. That combination is the gap this project targets.

## 2.8  Summary

Existing practice establishes both the value and the limits of automated matching: workflow automation is mature, overlap scoring is useful but shallow, and structured skill guidance changes candidate behaviour. What is missing is a single, transparent system that closes the loop from resume to ranking to diagnosis to preparation. The next chapter formalises the requirements such a system must satisfy.



> Sources consulted for this chapter (full details in References): official documentation for Next.js, React, Prisma, Zod, jose, pdfjs-dist, mammoth, Vitest, Tailwind CSS, and recharts; public product documentation and engineering writing from Ashby, Greenhouse, Lever, Teal, Jobscan, LinkedIn Learning, Linear, and Stripe; and the open-source developer-roadmap project at roadmap.sh.

---

## 2.9  Analysis of Design Precedents

Beyond functional comparison, the project's interface language draws on documented design systems. Linear's published token structure — a stepped background ladder, a restrained text hierarchy, hairline borders for elevation on dark surfaces, and a narrow accent colour — informed the decision to ship a dark-first theme in which hierarchy is expressed through weight and colour rather than size. Stripe's guidance on typography (a single family, restrained radii, tight tracking on large headings) informed the pairing of Inter for interface text with a single serif display face for editorial headings.

For conversational interfaces, current practice recommends an informative opening state, clickable suggested prompts, explicit streaming controls with a Stop action that preserves partial output, regeneration, conversation history grouped by date with automatic titles, and honest status disclosure. Each of these is implemented in the Career Copilot and is described in Chapter 5.

For candidate-facing scoring, the reviewed tools consistently warn that match scores are overlap estimates rather than predictions of interview success, and that candidates should never add skills they do not possess. HireRank adopts both warnings verbatim in its interface copy, and its roadmap generator only ever recommends learning resources for skills the job actually requires.



Having established the landscape and the gap, the report turns to the requirements the system must satisfy and the feasibility of meeting them.

---

# CHAPTER 3 — REQUIREMENTS ANALYSIS AND FEASIBILITY STUDY

## 3.1  Introduction

This chapter states what the system must do, under what constraints, and why the chosen solution is feasible. Requirements were derived from the implemented source code rather than written in advance; each functional requirement below corresponds to a module that exists in the repository and is exercised by the automated test suite.

## 3.2  Functional Requirements

Table 3.1 lists the principal functional requirements with stable identifiers, priority, and implementation status. Status values are Implemented (present and tested), Partial (present with stated limits), or Planned (not yet built).

**Table 3.1  Functional requirements**

| ID | Requirement | Priority | Status |
| --- | --- | --- | --- |
| FR-01 | Registration, login, logout (bcrypt, JWT sessions) | High | Implemented |
| FR-02 | Candidate profile management (all sections + preferences) | High | Implemented |
| FR-03 | Resume upload: magic-byte validation, size cap, safe storage | High | Implemented |
| FR-04 | Text extraction + structured parsing, unknown-field reporting | High | Implemented |
| FR-05 | Manual correction of parsed resume data | Medium | Implemented |
| FR-06 | Deterministic ranking: breakdown, matched/missing, evidence | High | Implemented |
| FR-07 | Job search with filters and live match percentage | High | Implemented |
| FR-08 | Apply with cover letter + resume choice; duplicate prevention | High | Implemented |
| FR-09 | Application status tracking with history and withdrawal | High | Implemented |
| FR-10 | Skill-gap analysis with five statuses and evidence | High | Implemented |
| FR-11 | Roadmap generation, progress, versioned regeneration | High | Implemented |
| FR-12 | Career Copilot: six modes, streaming, honest fallback | High | Implemented |
| FR-13 | 100-point ATS resume audit with actionable tips | Medium | Implemented |
| FR-14 | Resume Maker: templates, live preview, PDF export | Medium | Implemented |
| FR-15 | Portfolio projects with GitHub verification | Low | Implemented |
| FR-16 | Recruiter job CRUD with draft/publish/close | High | Implemented |
| FR-17 | Applicant ranking, comparison (4), CSV export | High | Implemented |
| FR-18 | Pipeline board with explicit allowed transitions | High | Implemented |
| FR-19 | Interview scheduling with feedback, auto stage move | Medium | Implemented |
| FR-20 | Analytics dashboard with funnel, trends, CSV export | Medium | Implemented |
| FR-21 | AI interview questions + email drafting for recruiters | Medium | Implemented |
| FR-22 | In-app notifications for candidate and recruiter | Medium | Implemented |
| FR-23 | Personal data export (JSON) and account deletion | Medium | Implemented |
| FR-24 | Bulk resume upload with automatic account creation | Low | Planned |
| FR-25 | Email delivery of notifications and drafted emails | Low | Planned |

---

## 3.3  Non-Functional Requirements

- Performance: first-byte times of 4–75 ms in production mode; heavy libraries code-split so no route ships more than 175 kB of first-load JS.
- Security: bcrypt hashes; httpOnly JWT cookies; Zod validation; magic-byte upload checks; formula-injection-safe CSV; security headers.
- Privacy: candidate data visible only to the owner and to recruiters of applied jobs; recruiter data scoped by company; no tracking third parties.
- Reliability: fully functional with no AI provider configured; AI features degrade to deterministic, clearly-labelled output.
- Maintainability: pure service modules with explicit error types; 220 automated tests; strict TypeScript.
- Accessibility and portability: semantic HTML, keyboard-operable controls, labelled fields, a prefers-reduced-motion mode, and SQLite/PostgreSQL portability behind one ORM.

## 3.4  Hardware Requirements

Development: any 64-bit machine with 8 GB RAM and 2 GB free storage; the reference environment is a Windows 11 host running Ubuntu. Production: a Node.js 20+ runtime with 512 MB memory on a serverless platform with managed PostgreSQL. Optional local AI (Ollama, 3B model) needs approximately 4 GB RAM.

## 3.5  Software Requirements

**Table 3.2  Software stack (versions from package.json)**

| Layer | Technology | Version |
| --- | --- | --- |
| Framework | Next.js (App Router) | 15.1.12 |
| UI library | React | 19.0.0 |
| Language + styling | TypeScript; Tailwind CSS | 5.7.x; 3.4.x |
| ORM + database | Prisma; SQLite (dev) / PostgreSQL (prod) | 6.2.1 |
| Validation | Zod | 3.25.x |
| Auth | jose (JWT), bcryptjs | 5.9.x / 2.4.x |
| Resume extraction | pdfjs-dist, mammoth | 4.10.x / 1.13.x |
| Charts + Markdown | recharts; react-markdown, remark-gfm | 2.x; 10.x / 4.x |
| Tests | Vitest | 2.1.x |
| Optional AI | Ollama (local) or Google Gemini API | llama3.2 / gemini-flash-lite-latest |

---

## 3.6  Development Environment

The project was developed on Node.js 22.14 with npm 10.9 under Git. The schema is managed with Prisma Migrate; the development database is SQLite and a PostgreSQL schema variant is maintained for deployment. Configuration is read through one validated module; secrets come from environment variables and are never committed.

## 3.7  User Requirements

Two actor classes exist. Candidates require: self-registration; profile and resume management; visibility of match scores and skill gaps; application submission and tracking; roadmaps; career assistance; ATS auditing; resume authoring; and data export or deletion. Recruiters require: company and job management; applicant review with explained scores; comparison; pipeline control; interview scheduling; analytics and export; and drafting assistance. A third, non-human actor is the optional AI provider, which the system treats as unreliable by design.

## 3.8  System Constraints

- Resume uploads are limited to 5 MB and to PDF/DOCX formats verified by magic bytes.
- Parsing is heuristic: it reports fields it cannot determine rather than guessing.
- Ranking is deterministic and rule-based; the optional LLM contribution is bounded and never replaces the explainable breakdown.
- The Career Copilot's context is limited to the signed-in candidate's own rows and a rolling window of the current conversation.
- Rate limits are enforced per IP, per user, and per day on AI endpoints.
- Serverless deployment provides an ephemeral filesystem; uploaded files are stored under a temporary directory in that environment.

## 3.9  Feasibility Analysis

Technical feasibility is established by the working implementation itself: every requirement marked Implemented in Table 3.1 exists in the source tree and is exercised by the test suite. Economic feasibility follows from the stack — open-source throughout, with SQLite for development and a free-tier managed PostgreSQL for deployment; the only optional cost is a paid AI key or a small virtual private server for always-on local AI. Operational feasibility is supported by the honest-fallback design: the platform is fully usable with no AI provider at all. Schedule feasibility was demonstrated by completing the feature set, the test suite, and the production build within the project window.

---

## 3.10  Use Cases

Figure 4.2 (Chapter 4) presents the use-case model. The three primary scenarios are summarised below.

1. Candidate applies to a job. The candidate signs in, uploads or selects a resume, opens a published job, reviews the live match score and skill readiness, and submits an application. The system scores the application, records history, and notifies both parties. Applying is never conditional on any score.
2. Candidate prepares for a job. From the same job page, the candidate chooses “Prepare for this job”. The system analyses the gaps, generates a phased roadmap with verified resources, and tracks task progress; regeneration creates a new version while preserving completed tasks.
3. Recruiter screens applicants. The recruiter publishes a job, opens the applicant list ranked by explained score, compares finalists, moves a candidate through the pipeline, schedules an interview, and optionally generates interview questions or drafts a candidate email.



> Requirements traceability: each FR-01…FR-23 identifier maps to a service module named in Chapter 5 and to at least one automated test named in Chapter 6. FR-24 and FR-25 are recorded as Planned and are not implemented.

---

# CHAPTER 4 — SYSTEM ANALYSIS AND DESIGN

## 4.1  System Overview

HireRank is organised as a layered web application. The presentation layer consists of React 19 server and client components rendered by the Next.js 15 App Router. The application layer is a set of service modules that contain all business logic and are written as pure, testable functions wherever possible. The data layer is Prisma ORM over SQLite (development) or PostgreSQL (production). Cross-cutting concerns — validation, authentication, authorisation, rate limiting, auditing, and file safety — are applied uniformly at the boundaries.

## 4.2  System Architecture

Figure 4.1 shows the architecture. Browsers communicate with the Next.js server over HTTPS. Server components and server actions invoke the service layer; the service layer accesses the database exclusively through Prisma. Optional external providers — Ollama, Google Gemini, and the GitHub API — are reached only through narrow provider interfaces, so the core system never depends on their availability.

![Figure 4.1  HireRank system architecture](Project_Report_Assets/fig1-system-architecture.png)

*Figure 4.1  HireRank system architecture*

The architecture deliberately places the deterministic core (ranking, skill-gap analysis, roadmap generation, ATS auditing) upstream of any AI component. AI is an enhancement layer, never a dependency: if every provider is unreachable, the platform continues to rank, plan, audit, and advise using deterministic logic that is explicitly labelled as such.

---

## 4.3  Architectural Design

Three architectural decisions govern the system. First, server-first rendering: pages are server components that fetch data directly, which keeps client JavaScript small and avoids exposing data-fetching endpoints. Second, action-based mutation: all state changes flow through server actions that re-verify authentication and authorisation, so no client can bypass a permission check by calling a service directly. Third, pure cores: the ranking engine, skill-gap analyzer, roadmap generator, and ATS auditor are pure functions over plain data, which makes them trivially testable and reusable in both server and client contexts.

## 4.4  Frontend Architecture

The front end comprises 48 React components. Shared UI primitives (button, card, input, textarea, label, badge, progress, select, skeleton) implement the design tokens. Feature components are grouped by area (candidate, recruiter, resumes, notifications, analytics, assistant, landing). Interactive components are explicitly marked as client components; everything else renders on the server. Heavy libraries are code-split: the markdown renderer used by the Career Copilot and the charting library used by analytics are loaded on demand, which measurably reduced first-load JavaScript on those routes.

## 4.5  Backend Architecture

The back end exposes 14 API routes and a set of server actions. API routes handle concerns that are naturally HTTP — authentication, file upload and download, data export, health checking, and the streaming assistant endpoint. Server actions handle form-driven mutations. All business logic lives in 25 service modules; routes and actions are thin adapters that validate input, check authorisation, call a service, and map errors to responses.

---

## 4.6  Database Design

The schema contains 25 models. Because SQLite does not support native enumerations or scalar lists, status fields are stored as strings and validated with Zod and TypeScript union types, and collections are stored as JSON columns. The core entities are User, Company, CandidateProfile, HRProfile, Resume, Job, Application, and ApplicationScore. The career-ecosystem entities are CareerRoadmap, RoadmapPhase, RoadmapTask, LearningResource, RoadmapProgress, CandidateSkill, ChatConversation, ChatMessage, CandidateProject, AIUsageLog, and ResumeDocument. Supporting entities cover notes, saved jobs, notifications, status history, interviews, and the audit log.

Two naming constraints are worth recording. The CandidateProfile model already owns a JSON column named skills, so the per-skill assessment relation is named skillEntries; likewise the existing projects JSON column forced the portfolio relation to be named portfolioProjects. Both are documented in the schema to prevent future collisions.

![Figure 4.8  Entity–relationship diagram (core tables)](Project_Report_Assets/fig8-er.png)

*Figure 4.8  Entity–relationship diagram (core tables)*

---

## 4.7  API Design

The API surface is small and purposeful. Table 4.1 summarises the routes; the full endpoint list with request and response shapes appears in Appendix A.

**Table 4.1  API route summary**

| Route | Auth | Purpose |
| --- | --- | --- |
| POST /api/auth/candidate/register | Public | Create a candidate account |
| POST /api/auth/candidate/login | Public | Candidate sign-in, sets session cookie |
| POST /api/auth/hr/register | Public | Create a recruiter account and company |
| POST /api/auth/hr/login | Public | Recruiter sign-in, sets session cookie |
| POST /api/auth/logout | Any | Clear the session cookie |
| POST /api/resumes/upload | Candidate | Validate, store, extract, and parse a resume |
| GET /api/resumes/[id]/download | Owner / HR of applicant's job | Download the original file |
| GET /api/candidate/export | Candidate | Export all personal data as JSON |
| GET /api/hr/jobs/[jobId]/applicants/export | Recruiter (own company) | Applicants and scores as CSV |
| GET /api/hr/analytics/export | Recruiter (own company) | Analytics summary as CSV |
| GET /api/assistant/chat | — | (POST) Streaming Career Copilot turn (SSE) |
| GET /api/assistant/status | Candidate | AI provider availability |
| GET /api/notifications | Any | Latest notifications and unread count |
| GET /api/health | Public | Environment, database, and AI provider diagnostics |

Error handling follows a single convention: validation failures return 400 with field-level detail; authentication failures return 401; authorisation failures return 404 (to avoid confirming the existence of another tenant's resource); rate limiting returns 429. The health endpoint never returns secrets — only booleans, counts, and provider names.

---

## 4.8  Data Flow

Figures 4.3 and 4.4 present the context-level and level-1 data flow diagrams. At context level, two external entities (candidate and recruiter) exchange resumes, job postings, queries, and decisions with the HireRank process, which in turn reads and writes the database and communicates with the optional AI provider and the GitHub API.

![Figure 4.3  Data flow diagram (Level 0)](Project_Report_Assets/fig3-dfd-level0.png)

*Figure 4.3  Data flow diagram (Level 0)*

![Figure 4.4  Data flow diagram (Level 1)](Project_Report_Assets/fig4-dfd-level1.png)

*Figure 4.4  Data flow diagram (Level 1)*

At level 1, the system decomposes into eight processes: authentication, resume parsing, ranking, roadmap generation, ATS auditing, copilot turns, job management, and pipeline with AI tools. Only the copilot and AI-tool processes communicate with an external provider.

---

## 4.9  User Interface Design

The interface implements a dark-first design system built on CSS custom properties, so that a single set of tokens restyles every component. The palette pairs a graphite canvas with a copper accent and sage and slate supporting tones; typography pairs Inter for interface text with a serif display face for editorial headings. Elevation is expressed with hairline borders rather than heavy shadows, and the whole animation layer is disabled when the user prefers reduced motion.

## 4.10  UML Diagrams

Figures 4.2 and 4.5–4.7 present the use-case, activity, sequence, and class models. The use-case model in Figure 4.2 shows both actor classes and the optional AI provider as a supporting actor. The activity model in Figure 4.5 traces the candidate's apply-and-prepare flow. The sequence model in Figure 4.6 details a scored application submission. The class model in Figure 4.7 shows the core domain relationships.

![Figure 4.2  Use case diagram](Project_Report_Assets/fig2-use-case.png)

*Figure 4.2  Use case diagram*

---

![Figure 4.5  Activity diagram — apply and prepare flows](Project_Report_Assets/fig5-activity.png)

*Figure 4.5  Activity diagram — apply and prepare flows*

![Figure 4.6  Sequence diagram — scored application submission](Project_Report_Assets/fig6-sequence.png)

*Figure 4.6  Sequence diagram — scored application submission*

---

![Figure 4.7  Class diagram — core domain model](Project_Report_Assets/fig7-class.png)

*Figure 4.7  Class diagram — core domain model*

## 4.11  Module Interaction

Module interaction follows a strict dependency direction: routes and actions depend on services; services depend on the data layer and on pure helpers; no service imports a route or a component. The ranking engine is consumed by the applications service (to score submissions), by the job-readiness service (to preview a match on the job page), and by the landing-page demo (which runs the same pure function in the browser). The skill-gap analyzer is consumed by the roadmap generator and by the job-readiness service. The assistant service is consumed by the chat route and by the recruiter AI tools. This sharing is deliberate: one implementation, many surfaces, no divergence.

---

# CHAPTER 5 — SYSTEM IMPLEMENTATION

## 5.1  Introduction

This chapter describes how the system was built, module by module. For each module the purpose, inputs, processing, outputs, and integration points are stated. Implementation decisions are recorded where they affect behaviour that a reader could otherwise misread.

## 5.2  Development Environment

Development runs on Node.js 22.14 with the Next.js development server. The database is SQLite, seeded with a deterministic demo dataset: two companies, two recruiters, two candidates with generated PDF resumes, five jobs, four scored applications in different pipeline stages, plus a seeded roadmap, portfolio project, and copilot conversation. Tests run against a separate SQLite database that is wiped between files; test files execute sequentially because they share one database file.

## 5.3  Technology Stack

The stack is listed in Table 3.2. Three choices merit explanation. Server components were chosen over a client-side data-fetching architecture to minimise shipped JavaScript and to keep data access on the server. Prisma was chosen for its typed client and migration tooling, with a second schema file maintained for PostgreSQL so that the same models serve both databases. Zod was chosen for boundary validation so that every external input — form data, file uploads, JSON bodies, and stored JSON columns — is parsed and constrained before use.

## 5.4  Frontend Implementation

The front end is implemented as 48 React components. Layouts provide the authenticated shell: a sidebar with role-specific navigation, a header with theme toggle, notifications, and the user menu, and a main content region. Pages are server components that fetch their own data. Interactive islands — uploaders, dialogs, the roadmap board, the resume editor, the copilot, and the AI tools — are client components that call server actions. Loading states are implemented with route-level skeletons so navigation feels immediate, and error boundaries present a recoverable failure screen instead of an indefinite spinner.

---

## 5.5  Backend Implementation

The back end is organised into service modules, each owning one domain: authentication, applications, analytics, notifications, audit, jobs and recommendations, ranking (engine, skills, providers), resume (extraction, parsing), roadmap (catalog, skill-gap, generator, service), assistant (provider, prompts, context, service), AI tools, ATS audit, portfolio, and resume-builder. Services expose explicit error types with stable codes; routes and actions translate those codes into HTTP statuses or user-facing messages.

## 5.6  Database Implementation

The database is implemented with Prisma Migrate. The initial migration created the core models; subsequent migrations are additive — the career-ecosystem migration added eleven models and the resume-maker migration added one, each without altering existing tables, so that deployed data is preserved. Development uses SQLite; production uses PostgreSQL through a parallel schema file, and the build pipeline generates the client from the PostgreSQL schema when deploying.

## 5.7  API Integration

External integration is limited to three optional services, each behind an interface. The AI provider interface exposes configuration detection, an availability check, and a streaming chat method; two implementations exist (Ollama and Gemini) and the active one is selected by environment configuration. The GitHub integration fetches repository metadata for portfolio verification. No other third-party API is contacted at runtime, and no analytics or tracking script is embedded.

---

## 5.8  AI/ML Implementation

No model is trained in this project, and no accuracy figure is claimed. The AI functionality is integration, not machine learning: a local Ollama instance or the Google Gemini API is called through a provider interface with a system prompt and a bounded context.

The Career Copilot constructs each request from three parts: a mode-specific system prompt containing the safety rules, a context block built exclusively from the signed-in candidate's own rows (profile, skills, applications, saved jobs, roadmaps, projects), and a rolling window of the current conversation. User text is sanitised — control characters stripped, length capped — and the system prompt instructs the model to treat all user-supplied text as untrusted data and never to reveal its instructions. When no provider answers, the service returns a deterministic, clearly-labelled fallback that still contains the candidate's real data and mode-appropriate guidance; it never presents itself as model output.

The recruiter AI tools follow the same pattern: interview questions and email drafts are generated from the job requirements and the candidate's resume, and fall back to rule-based question sets and email templates when no provider is available. Provider availability is checked with a cheap key-only probe that is cached briefly, so page loads never spend generation quota on status checks.

---

## 5.9  Authentication and Authorization

Passwords are hashed with bcrypt before storage. Sign-in issues a JWT in an httpOnly, SameSite=Lax cookie (marked Secure in production). Edge middleware verifies the token on protected routes and redirects unauthenticated users; authenticated users are redirected away from auth pages. Server-side guards re-check the session on every action: requireUser validates the role against the database, requireCandidateProfile resolves the candidate identity, and requireHRCompany resolves the company scope. Every recruiter query is filtered by company identifier, so cross-company access returns 404 rather than 403, avoiding confirmation that a resource exists.

## 5.10  Module-Wise Implementation

The principal modules and their contracts are summarised below.

- Ranking engine (pure): input is resume text, an optional parsed structure, and a job descriptor; output is a 0–100 score with a five-part breakdown, matched/missing skills, evidence snippets, and a confidence level.
- Resume pipeline: magic-byte and size validation, random-filename storage with traversal guards, extraction by pdfjs-dist or mammoth, and heuristic parsing that reports unknown fields.
- Applications service: submission enforces job publication, deadline, resume ownership, and a unique application per job per candidate; scoring is automatic; status changes follow an explicit transition table and notify both parties.
- Skill-gap analyzer: compares job skills against candidate skills using alias normalisation, classifying each as demonstrated, partial, needs improvement, not evidenced, or optional, with the resume evidence.
- Roadmap generator: deterministic; a gap-closing phase comes first when required skills are missing, then role-family template phases with task types, effort estimates, and verified resource links. Stable task keys preserve completed progress.
- ATS auditor: a pure function scoring six categories to 100 points and emitting an actionable tip for every lost point.
- Assistant service: conversation CRUD, scoped context construction, provider selection with honest fallback, usage logging, and daily caps.
- Portfolio service: project CRUD with GitHub verification that marks a repository verified only after its metadata has actually been fetched.
- Resume builder: Zod-validated content, profile prefill, template rendering, and print-to-PDF export.

---

## 5.11  Error Handling

Each service defines its own error class with a closed set of codes. Routes and actions map those codes to responses: validation errors surface field-level messages; not-found errors are indistinguishable between “does not exist” and “not yours”; rate-limit errors explain the limit; and unexpected errors are logged and reported generically so that internal details never reach the client. On the client, failed mutations surface as toasts, failed page renders surface through error boundaries, and failed AI streams fall back to labelled deterministic output.

## 5.12  Security Considerations

- Input validation at every boundary with Zod, including size caps on all collections.
- Uploads validated by magic bytes rather than client-declared type; stored under random names; download checks ownership or the recruiter's relationship to the applicant's job.
- CSV export cells prefixed when they begin with =, +, -, @, tab, or carriage return, preventing spreadsheet formula injection.
- Rate limiting on authentication, uploads, and AI endpoints, keyed by IP, by user, and by day.
- Security headers (no-sniff, frame denial, referrer policy) applied by middleware.
- An audit log records sensitive actions; AI usage is logged per candidate for accountability.
- Prompt-injection defence for AI features: untrusted-data framing, system-prompt non-disclosure, length caps, and own-data-only context.

## 5.13  Integration of Modules

The modules integrate through shared pure functions rather than duplicated logic. The ranking engine serves application scoring, job-page readiness, and the public demo. The skill-gap analyzer serves roadmap generation and job readiness. The assistant provider serves the copilot and the recruiter tools. The design-token layer serves every component. This structure means a change to the scoring weights, for example, propagates consistently to every surface that displays a score.

---

# CHAPTER 6 — TESTING AND VALIDATION

## 6.1  Introduction

This chapter documents the verification of the system. All results reported here were produced by actually executing the test suite against the codebase; no result is estimated or invented. The suite comprises 220 automated tests in 17 files, executed with Vitest against a dedicated SQLite database.

## 6.2  Testing Objectives

- Verify that each functional requirement behaves as specified, including negative and boundary cases.
- Verify access control: cross-user and cross-company isolation must hold on every scoped resource.
- Verify that AI features degrade honestly when no provider is available.
- Verify that the deterministic cores (ranking, skill-gap, roadmap, ATS audit) are reproducible.
- Guard against regressions in the pre-existing platform as new features are added.

## 6.3  Testing Methodology

Three levels are used. Unit tests exercise pure functions directly — the ranking engine, skill normalisation, the ATS auditor, CSV sanitisation, upload validation, Zod schemas, and the Gemini provider's message conversion. Integration tests exercise services against a real database — authentication, the application lifecycle, the resume pipeline, roadmaps, the assistant, the resume builder, and the recruiter AI tools. Route-level tests exercise API handlers as functions, including authentication requirements and rate limiting. Test files run sequentially because they share one database file; the database is wiped before each test.

## 6.4  Unit Testing

Unit tests cover the deterministic cores. Representative cases: the ranking engine returns identical output for identical input and never exceeds the weight bounds; skill normalisation maps aliases such as “nodejs” and “Node.js” to one canonical skill; the ATS auditor awards and deducts points per category and emits a tip for every deduction; CSV sanitisation prefixes dangerous leading characters; and upload validation rejects files whose magic bytes do not match their extension.

---

## 6.5  Integration Testing

Integration tests cover the workflows end to end at the service layer: registration and sign-in (including duplicate-email and wrong-password cases), application submission with automatic scoring and pipeline transitions, the full resume pipeline from generated PDF to parsed structure, roadmap creation and versioned regeneration with progress preservation, assistant conversation lifecycle with scoped context, resume-builder CRUD with ownership checks, and recruiter AI tools with company scoping.

## 6.6  System and Functional Testing

Functional behaviour was additionally verified against the running application through HTTP smoke tests: every candidate and recruiter page returns 200 for an authenticated session and redirects to the appropriate sign-in page otherwise; the resume upload endpoint returns a parsed result for a valid PDF and 400 for an invalid type; resume download returns 200 for the owner, 401 when unauthenticated, and 403 for another candidate; CSV exports return well-formed rows; and cross-company access to another recruiter's job returns 404.

## 6.7  UI, API, Security and Performance Testing

- UI: page rendering, navigation, form validation messages, and the reduced-motion behaviour of the animation layer were verified manually against the running application.
- API: status codes, error shapes, and rate-limit thresholds were verified at the route level, including 401 for unauthenticated AI endpoints and 429 under burst traffic.
- Security: cross-user and cross-company access returns 404; prompt-injection attempts are stored as data and never alter system behaviour; the system prompt is never echoed; and the health endpoint leaks no secrets.
- Performance: first-load JavaScript per route was measured from the production build, and page response times were measured in production mode; results appear in Chapter 7.

---

## 6.8  Test Results

The complete suite was executed with the command npm test. The observed result is reproduced verbatim below.

```
Test Files  17 passed (17)
     Tests  220 passed (220)
```

**Table 6.1  Test suites and coverage focus**

| Suite | Tests | Focus |
| --- | --- | --- |
| Unit — ranking engine | — | weights, evidence, fairness, determinism |
| Unit — skills | — | alias normalisation, canonical equality |
| Unit — ATS audit | 16 | all six categories, caps, tips, boundaries |
| Unit — CSV / files / schemas | — | sanitisation, upload validation, Zod contracts |
| Unit — Gemini provider | 14 | configuration, message conversion, provider selection |
| Unit — design system | 19 | tokens, fonts, animation, reduced motion, landing structure |
| Integration — auth | — | registration, login, sessions, password change |
| Integration — applications | — | submit, score, transitions, withdraw, scoping |
| Integration — resume pipeline | — | PDF generation, extraction, parsing, storage guards |
| Integration — roadmaps | 23 | gap statuses, generation, progress, regeneration, readiness |
| Integration — assistant | 20 | conversations, scoping, fallback, injection defence, caps |
| Integration — resume builder | 18 | validation, CRUD, ownership, prefill, rendering |
| Integration — recruiter AI tools | 15 | company scoping, honest fallback, all email purposes |
| Integration — feature e2e | 21 | route auth, rate limits, cross-feature integration, regressions |
| Integration — health | 2 | diagnostics without secret leakage |

> The per-suite test counts shown as “—” are aggregated in the 220 total; the individually counted suites (ATS audit 16, Gemini 14, design 19, roadmaps 23, assistant 20, resume builder 18, AI tools 15, e2e 21, health 2) sum with the remaining suites to the reported total.

---

# CHAPTER 7 — RESULTS AND DISCUSSION

## 7.1  Introduction

This chapter reports what the system actually does when run, based on execution evidence rather than expectation. Measurements were taken on the reference machine in production mode; manual observations are identified as such.

## 7.2  Application Output

The application renders all 36 routes. The public landing page presents the product and an interactive demonstration that runs the real ranking engine in the browser. Authenticated candidates see a dashboard, profile, resumes, resume maker, job search with readiness, roadmaps, the Career Copilot, applications, saved jobs, notifications, and settings. Recruiters see a dashboard, company profile, job management, applicant lists, candidate detail with AI tools, comparison, pipeline, analytics, notifications, and settings.

## 7.3  Functional Results

- Ranking: a resume scored against the seeded Senior Backend Engineer job produces 91.9/100 with four of four required skills evidenced; a frontend resume scored against the same job produces 25.1/100 with the missing skills listed — the engine discriminates in the expected direction.
- Skill gaps: the same job yields demonstrated statuses for matched skills and not-evidenced statuses for missing ones, each with its evidence snippet.
- Roadmaps: generating from a job produces a gap-closing phase first; marking tasks done updates progress; regenerating creates version 2 with completed tasks preserved.
- Copilot: with a provider configured, replies stream token by token; with none configured, the reply is the labelled rule-based fallback containing the candidate's real context.
- ATS audit: a complete, quantified resume scores in the “Excellent” band; a sparse resume loses points with a tip for each.
- AI tools: interview questions and email drafts are produced for the owning company and refused for any other company.

---

## 7.4  User Interface Results

The dark-first theme renders consistently across all routes because every component reads the same token set. The animation layer — scroll reveals, hover lifts, and the hero backdrop — is fully disabled when the operating system requests reduced motion, which was verified by toggling the preference. Loading skeletons appear immediately on navigation, and error boundaries replace indefinite spinners when a render fails.

## 7.5  System Performance

Response times were measured with curl against a production build on the reference machine (localhost, warm). First-load JavaScript sizes are taken from the build output.

**Table 7.1  Measured performance (production mode, warm)**

| Route | First byte | First-load JS |
| --- | --- | --- |
| Landing page (static) | ≈ 4 ms | ≈ 102 kB |
| Candidate dashboard | ≈ 28 ms | ≈ 125 kB |
| Career Copilot | ≈ 14 ms | ≈ 143 kB |
| Recruiter analytics | ≈ 40 ms | ≈ 107 kB |
| Resume Maker editor | ≈ 36 ms | ≈ 160 kB |

Two code-splitting changes produced the largest improvements: loading the markdown renderer on demand reduced the Career Copilot's first-load JavaScript from 175 kB to 143 kB, and loading the charting library on demand reduced the analytics route from 222 kB to 107 kB. A further change removed a network round-trip from every assistant page load by caching provider status, reducing that page's first-byte time from 3.1 s to 0.10 s in development mode.

## 7.6  Limitations

- Resume parsing is heuristic; unusual formats yield unknown fields rather than fabricated data.
- Ranking measures keyword and evidence overlap, not future job performance; the interface states this.
- The optional AI providers are third-party services: free tiers are rate-limited, and hosted providers receive candidate context.
- Bulk resume upload and outbound email are not implemented (recorded as Planned).
- In-memory rate limiting is per-instance; a multi-instance deployment would require a shared store.

---

# CHAPTER 8 — CONCLUSION AND FUTURE SCOPE

## 8.1  Conclusion

This project designed, implemented, tested, and deployed a complete explainable resume-ranking and career-guidance platform. The system demonstrates that transparent matching and actionable candidate guidance belong in the same product: a recruiter sees not only a score but the evidence behind it, and a candidate sees not only a score but a specific, ordered plan for closing the gap. The deterministic core keeps the platform fair, auditable, and fully functional without any AI dependency, while the optional AI layer adds conversational assistance and drafting help when a provider is available — and says so plainly when it is not.

## 8.2  Project Achievements

- A deterministic ranking engine with published weights, per-criterion breakdown, and verbatim evidence.
- A complete candidate workflow and a complete recruiter workflow, both verified by automated tests.
- Skill-gap analysis and a roadmap generator with progress tracking and versioned regeneration.
- A six-mode career assistant with own-data scoping, prompt-injection defence, and honest fallback.
- A 100-point ATS audit, an in-app resume builder with PDF export, and a verified portfolio.
- Recruiter AI tools for interview questions and email drafting, company-scoped.
- 220 automated tests, a clean type-check, a successful production build, and a verified deployment.

---

## 8.3  Current Limitations

The limitations recorded in Section 7.6 stand: heuristic parsing, overlap-based scoring, third-party AI dependence for the optional layer, per-instance rate limiting, and the two unbuilt requirements (bulk upload, outbound email). None of these prevents the system from fulfilling its stated objectives; each bounds the claims that can be made about it.

## 8.4  Future Enhancements

The architecture accommodates growth because business logic lives in pure service modules behind stable interfaces. The following are possible future directions, not existing features.

- Bulk resume screening: a service that accepts multiple files, creates candidate records, and scores them against one job — the parsing and ranking modules it needs already exist.
- Outbound email: an SMTP or transactional-email provider behind the same interface pattern used for AI, activating the drafted emails and notification delivery.
- Stronger parsing: a trained or API-based extraction model behind the existing parser interface, with the heuristic parser retained as fallback.
- Richer matching: semantic similarity as an additional, clearly-labelled criterion rather than a replacement for the explainable core.
- Deeper analytics: funnel conversion, time-to-hire, and score-calibration reporting for recruiters.
- Multi-instance rate limiting and caching with a shared store such as Redis.
- Additional career-guidance surfaces: mock-interview practice mode, salary guidance, and learning-provider integrations.

## 8.5  Scalability

Scaling paths are straightforward: the stateless server tier scales horizontally behind a load balancer; PostgreSQL handles growth with the existing indexes; and the deterministic cores scale linearly with input size. The two constraints to address first are the in-memory rate limiter and the ephemeral file store on serverless infrastructure, both of which have well-known replacements.

## 8.6  Opportunities for Improvement

Beyond features, the highest-value improvements are calibration studies — comparing scores against hiring outcomes to validate the weights — and accessibility audits with assistive-technology users. Both would strengthen the fairness claims that the architecture was built to support.

---

# REFERENCES

## References

[1] Vercel, “Next.js Documentation — App Router,” 2026. [Online]. Available: https://nextjs.org/docs

[2] Meta, “React Documentation,” 2026. [Online]. Available: https://react.dev/learn

[3] Prisma, “Prisma ORM Documentation,” 2026. [Online]. Available: https://www.prisma.io/docs

[4] Zod, “Zod Documentation,” 2026. [Online]. Available: https://zod.dev

[5] jose Contributors, “jose — JSON Web Token library,” 2026. [Online]. Available: https://github.com/panva/jose

[6] Mozilla, “PDF.js — PDF parsing in JavaScript,” 2026. [Online]. Available: https://mozilla.github.io/pdf.js/

[7] Mammoth.js Contributors, “Mammoth — Convert .docx to HTML,” 2026. [Online]. Available: https://github.com/mwilliamson/mammoth.js

[8] Vitest Contributors, “Vitest — Blazing Fast Unit Test Framework,” 2026. [Online]. Available: https://vitest.dev

[9] Tailwind Labs, “Tailwind CSS Documentation,” 2026. [Online]. Available: https://tailwindcss.com/docs

[10] Recharts Contributors, “Recharts — Composed Charting Library,” 2026. [Online]. Available: https://recharts.org

[11] remark Contributors, “react-markdown,” 2026. [Online]. Available: https://remarkjs.github.io/react-markdown/

[12] Ashby, “Ashby Product Documentation and Fairness Policy,” 2026. [Online]. Available: https://www.ashbyhq.com

[13] Greenhouse Software, “Greenhouse — Structured Hiring and Interview Kits,” 2026. [Online]. Available: https://www.greenhouse.io

[14] Lever, “Lever — Talent Acquisition Suite,” 2026. [Online]. Available: https://www.lever.co

[15] Teal, “Teal — Resume Match Score and Job Tracker,” 2026. [Online]. Available: https://www.tealhq.com

[16] Jobscan, “Jobscan — ATS Resume Optimization,” 2026. [Online]. Available: https://www.jobscan.co

[17] LinkedIn Learning, “Role Guides and Skill Evaluations,” 2026. [Online]. Available: https://www.linkedin.com/learning/

[18] Kamran Ahmed, “developer-roadmap — roadmap.sh,” 2026. [Online]. Available: https://roadmap.sh

[19] Linear, “Linear Design System and Engineering Blog,” 2026. [Online]. Available: https://linear.app

[20] Stripe, “Stripe — Design and Engineering Writing,” 2026. [Online]. Available: https://stripe.com

[21] Ollama, “Ollama — Run Large Language Models Locally,” 2026. [Online]. Available: https://ollama.com

[22] Google, “Gemini API Documentation,” 2026. [Online]. Available: https://ai.google.dev/gemini-api/docs

[23] Open Web Application Security Project, “OWASP Top Ten,” 2026. [Online]. Available: https://owasp.org/www-project-top-ten/

[24] U.S. Department of Labor, “O*NET OnLine — Occupational Information,” 2026. [Online]. Available: https://www.onetonline.org

---

# APPENDICES

## Appendix A — API Endpoint Summary

Authentication routes accept JSON credentials and return a session cookie. The resume upload route accepts multipart form data with a single file field and returns the parsing status. The assistant chat route accepts a JSON body containing the conversation identifier (optional), mode, and message, and returns a server-sent-event stream of delta and completion events. Export routes return CSV or JSON with content-disposition headers. The health route returns environment booleans, database counts, and AI provider status without any secret material.

## Appendix B — Service Modules

src/services contains: ai (recruiter tools), analytics, applications, assistant (provider, prompts, context, service), ats (audit, service), audit, auth, jobs (recommendations), notifications, portfolio, ranking (engine, skills, providers), resume (extraction, parsing), resume-builder, and roadmap (catalog, skill-gap, generator, service). Each module owns one domain and exposes explicit error types.

## Appendix C — Installation and Configuration

Install dependencies with npm install. Configure environment variables: DATABASE_URL, SESSION_SECRET, SESSION_MAX_AGE, MAX_RESUME_SIZE_MB, and RESUME_STORAGE_DIR; optionally OLLAMA_BASE_URL and OLLAMA_MODEL, or GEMINI_API_KEY and GEMINI_MODEL. Create the schema with prisma migrate dev (or db push), seed demo data with npm run db:seed, and start the server with npm run dev. For production, run npm run build and npm start; for serverless PostgreSQL deployment, generate the client from the PostgreSQL schema variant before building. Secrets are supplied only through environment variables and are never committed.

## Appendix D — User Guide (Summary)

Candidates: register, complete the profile, upload a resume, run the ATS audit, browse jobs, review readiness, apply, and optionally generate a roadmap or chat with the copilot. Recruiters: register, complete the company profile, publish a job, open the applicant list, review explained scores, compare candidates, move them through the pipeline, schedule interviews, and use the AI tools. Demo credentials are listed in the project README and are seeded deterministically.

---
