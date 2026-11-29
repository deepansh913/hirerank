// Report content — part 1: front matter, Chapter 1 (Introduction),
// Chapter 2 (Literature Review). Pages 1–14 of 40.
// Every statement reflects the ACTUAL HireRank implementation.

export const frontMatter = [
  // ── Page 1: Cover ──────────────────────────────────────────────────
  {
    page: 1,
    blocks: [
      { type: "cover" },
    ],
  },
  // ── Page 2: Certificate ────────────────────────────────────────────
  {
    page: 2,
    blocks: [
      { type: "h1", text: "CERTIFICATE" },
      { type: "spacer" },
      { type: "p", text: "This is to certify that the project entitled" },
      { type: "p-bold", text: "“AI-Powered Resume Ranking and Career Guidance System (HireRank)”" },
      { type: "p", text: "submitted by [STUDENT NAME], Roll Number [ROLL NUMBER], Registration Number [REGISTRATION NUMBER], in partial fulfilment of the requirements for the award of the degree of [DEGREE NAME] in [DEPARTMENT], [INSTITUTION NAME], [UNIVERSITY NAME], is a record of bona fide work carried out by the student under my supervision and guidance." },
      { type: "p", text: "The work presented in this report has not been submitted, either in part or in full, for the award of any other degree or diploma in this or any other institution." },
      { type: "spacer" },
      { type: "signature", left: "[PROJECT SUPERVISOR NAME]\nAssistant Professor\n[Department]", right: "[HEAD OF DEPARTMENT NAME]\nProfessor and Head\n[Department]" },
      { type: "spacer" },
      { type: "p-center", text: "Place: [CITY]        Date: [DD/MM/YYYY]" },
      { type: "spacer" },
      { type: "p-small", text: "Note: Items in square brackets are placeholders to be completed with institutional details. No institution, supervisor, or student identity has been invented." },
    ],
  },
  // ── Page 3: Declaration ────────────────────────────────────────────
  {
    page: 3,
    blocks: [
      { type: "h1", text: "DECLARATION" },
      { type: "spacer" },
      { type: "p", text: "I, [STUDENT NAME], Roll Number [ROLL NUMBER], Registration Number [REGISTRATION NUMBER], hereby declare that the project work embodied in this report entitled “AI-Powered Resume Ranking and Career Guidance System (HireRank)” has been carried out by me under the supervision of [SUPERVISOR NAME] and has not been submitted, in part or in full, for the award of any degree, diploma, or fellowship of this or any other university or institute." },
      { type: "p", text: "I further declare that all sources of information, technical documentation, published literature, and software libraries used in the course of this work have been duly acknowledged and referenced in accordance with accepted academic practice. Where third-party material has been used, it has been clearly identified and cited." },
      { type: "p", text: "I understand that the software system described in this report is a genuine, working implementation. All features described as implemented have been verified against the source code and the running application; features that are planned or possible extensions are explicitly identified as such and are not presented as existing functionality." },
      { type: "spacer" },
      { type: "signature", left: "[STUDENT NAME]\nRoll Number: [ROLL NUMBER]\n[Department]", right: "Date: [DD/MM/YYYY]\nPlace: [CITY]" },
    ],
  },
  // ── Page 4: Acknowledgement ────────────────────────────────────────
  {
    page: 4,
    blocks: [
      { type: "h1", text: "ACKNOWLEDGEMENT" },
      { type: "spacer" },
      { type: "p", text: "I would like to express my sincere gratitude to my project supervisor, [SUPERVISOR NAME], [Department], [Institution Name], whose guidance, technical insight, and constructive criticism shaped both the architecture of this system and the quality of this document. I am thankful to [HEAD OF DEPARTMENT NAME], Professor and Head of the [Department], for the academic environment and laboratory facilities that made this work possible." },
      { type: "p", text: "I acknowledge the broader software engineering community whose open-source work forms the foundation of this project: the Next.js and React teams at Vercel and Meta, the Prisma team for the type-safe data layer, the maintainers of Zod, jose, bcryptjs, pdfjs-dist, mammoth, recharts, react-markdown, and the Vitest project. The system also draws design and product inspiration from public engineering writing published by Linear and Stripe, and from the open developer-roadmap project maintained at roadmap.sh, whose approach to structured skill guidance informed the career-roadmap feature." },
      { type: "p", text: "I am grateful to my classmates and to the early users who tested the application, uploaded real resumes, and reported issues that materially improved the resume-parsing and scoring pipelines. Finally, I thank my family for their patience and encouragement throughout the development of this project." },
      { type: "spacer" },
      { type: "p-right", text: "[STUDENT NAME]" },
    ],
  },
  // ── Page 5: Abstract ───────────────────────────────────────────────
  {
    page: 5,
    blocks: [
      { type: "h1", text: "ABSTRACT" },
      { type: "spacer" },
      { type: "p", text: "Recruitment at scale is dominated by a single bottleneck: the manual screening of resumes against job descriptions. Human reviewers read the same documents repeatedly, apply inconsistent criteria, and rarely explain to candidates why they were or were not selected. Existing applicant-tracking systems automate storage and workflow but frequently treat matching as an opaque score, leaving recruiters unable to justify decisions and candidates unable to act on feedback. This project addresses that gap with HireRank, a full-stack, explainable resume-ranking and career-guidance platform." },
      { type: "p", text: "HireRank is implemented as a production-grade web application using Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Prisma ORM with SQLite for development and PostgreSQL for deployment, and Zod for validation. Its core is a deterministic, rule-based ranking engine that scores a resume against a specific job description across five weighted criteria — required skills (40), preferred skills (20), experience (15), role relevance (20), and projects (5) — and returns, for every score, a per-criterion breakdown, matched and missing skill lists, and verbatim evidence snippets from the resume. The engine never reads name, age, gender, nationality, or any other personal characteristic, and every score carries a methodology version for auditability." },
      { type: "p", text: "Beyond ranking, the system implements a career ecosystem. A skill-gap analyzer compares a candidate's profile against a job's requirements and classifies each skill as demonstrated, partial, needs improvement, not evidenced, or optional; a deterministic generator converts those gaps into phased career roadmaps with task types, verified learning resources, progress tracking, and versioned regeneration that preserves completed work. A Career Copilot provides six specialist conversational modes grounded exclusively in the candidate's own data, backed by an optional local Ollama model or Google Gemini, with an honest rule-based fallback whenever no provider is reachable. Candidates additionally receive a 100-point ATS readability audit of their resume, an in-app Resume Maker with print-to-PDF export, and a portfolio with GitHub repository verification. Recruiters receive company-scoped applicant ranking, a pipeline board, comparison views, analytics with CSV export, and AI-assisted interview-question and email drafting." },
      { type: "p", text: "Quality is enforced by 220 automated tests across 17 suites covering unit, integration, and route-level behaviour, including cross-user and cross-company access control, prompt-injection defence, and honest-fallback guarantees. The production build succeeds, and the deployed instance is verified end to end. The system demonstrates that transparent, evidence-based matching and actionable career guidance can be delivered in a single platform without sacrificing fairness, privacy, or explainability." },
      { type: "spacer" },
      { type: "p-bold", text: "Keywords: resume ranking, explainable matching, applicant tracking, skill-gap analysis, career roadmap, conversational AI, ATS optimisation, Next.js, Prisma, fair hiring." },
    ],
  },
  // ── Page 6: Table of Contents ──────────────────────────────────────
  {
    page: 6,
    blocks: [
      { type: "h1", text: "TABLE OF CONTENTS" },
      { type: "spacer" },
      { type: "toc" },
    ],
  },
  // ── Page 7: Lists ──────────────────────────────────────────────────
  {
    page: 7,
    blocks: [
      { type: "h1", text: "LIST OF FIGURES, TABLES AND ABBREVIATIONS" },
      { type: "h2", text: "List of Figures" },
      { type: "figure-list" },
      { type: "h2", text: "List of Tables" },
      { type: "table-list" },
      { type: "h2", text: "List of Abbreviations" },
      { type: "abbr-list" },
    ],
  },
];

export const chapter1 = [
  // ── Page 8 ─────────────────────────────────────────────────────────
  {
    page: 8,
    blocks: [
      { type: "chapter", text: "CHAPTER 1 — INTRODUCTION" },
      { type: "h2", text: "1.1  Introduction to the Project" },
      { type: "p", text: "HireRank is a full-stack web platform that connects job seekers with recruiters through explainable, evidence-based resume matching. A candidate uploads a resume, the system extracts and structures its content, and every application is scored against the specific job description it targets. Recruiters review applicants ranked by that score, with the reasoning behind each score visible at every step. Around this core, the platform provides career roadmaps derived from a candidate's measured skill gaps, an AI career assistant, a resume builder, and a 100-point ATS readability audit." },
      { type: "p", text: "The project was built as a genuine software engineering exercise: a real codebase of 36 pages, 14 API routes, 25 service modules, 48 React components, and 25 database models, verified by 220 automated tests and a successful production build. This report documents that system as it actually exists." },
      { type: "h2", text: "1.2  Background of the Problem" },
      { type: "p", text: "High-volume recruitment forces organisations to screen hundreds of resumes per opening. The dominant approach — manual review — is slow, expensive, and inconsistent: two recruiters reading the same resume frequently reach different conclusions, and neither can easily articulate the criteria applied. Commercial applicant-tracking systems solve storage and workflow but commonly present matching as a single opaque number. Recruiters cannot defend such a number to a hiring manager, and candidates receive no actionable feedback." },
      { type: "p", text: "A second, equally important problem sits on the candidate side. Job seekers rarely know which of their skills a target role actually requires, which are missing, and in what order to close the gaps. Generic career advice is abundant; personalised, evidence-based guidance derived from a specific job description and a specific resume is not." },
    ],
  },
  // ── Page 9 ─────────────────────────────────────────────────────────
  {
    page: 9,
    blocks: [
      { type: "h2", text: "1.3  Problem Statement" },
      { type: "p", text: "The problem addressed by this project is the absence of a single, transparent platform that (a) ranks resumes against job descriptions using criteria a human can inspect and defend, (b) explains every score with evidence drawn from the resume itself, (c) converts the resulting skill gaps into an actionable, personalised preparation plan, and (d) does so without scoring candidates on personal characteristics or requiring paid third-party AI services." },
      { type: "h2", text: "1.4  Motivation" },
      { type: "p", text: "Three observations motivated the design. First, explainability is a fairness requirement, not a feature: a score that cannot be decomposed cannot be audited for bias. Second, candidates act on feedback only when it is specific and honest — “you are missing Kubernetes and here is a verified resource” is useful; “your score is 62%” is not. Third, modern web technology makes it possible to deliver both experiences in one system: a typed, server-rendered application with a deterministic core and optional local AI, running at near-zero infrastructure cost." },
      { type: "h2", text: "1.5  Project Objectives" },
      { type: "ol", items: [
        "Design and implement a deterministic, explainable resume-ranking engine that scores a resume against a specific job description and exposes its full reasoning.",
        "Build a complete candidate workflow: registration, profile, resume upload and parsing, job search, application, and status tracking.",
        "Build a complete recruiter workflow: company and job management, applicant ranking, pipeline progression, comparison, analytics, and export.",
        "Implement skill-gap analysis and a career-roadmap generator that turns measured gaps into phased, trackable plans with verified learning resources.",
        "Implement a conversational career assistant with specialist modes, scoped strictly to the user's own data, with an honest fallback when no AI provider is available.",
        "Provide candidates with a 100-point ATS readability audit and an in-app resume builder with PDF export.",
        "Enforce security and privacy throughout: hashed passwords, JWT sessions, role-based access control, company-scoped data isolation, rate limiting, and safe file handling.",
        "Validate the system with an automated test suite and a production build, and document it honestly.",
      ] },
    ],
  },
  // ── Page 10 ────────────────────────────────────────────────────────
  {
    page: 10,
    blocks: [
      { type: "h2", text: "1.6  Scope of the Project" },
      { type: "p", text: "The system covers the candidate and recruiter sides of a single-company recruitment process: accounts, resumes, jobs, applications, scoring, roadmaps, career assistance, ATS auditing, resume authoring, portfolios, notifications, and analytics. It deliberately excludes payroll, background verification, offer-letter generation, multi-tenant company hierarchies, and direct integration with external job boards or email providers; notifications are in-application, and the AI email drafter produces text for the recruiter to send themselves." },
      { type: "h2", text: "1.7  Significance of the Project" },
      { type: "p", text: "For recruiters, the platform reduces screening time while increasing defensibility: every ranking decision is accompanied by its evidence. For candidates, it converts rejection-or-silence into a specific, actionable plan. For the fairness of automated screening generally, the project demonstrates a working alternative to opaque scoring — one in which the methodology is versioned, published in the interface, and inspectable per score." },
      { type: "h2", text: "1.8  Proposed Solution" },
      { type: "p", text: "HireRank implements a layered architecture: a React 19 front end rendered by the Next.js 15 App Router; a service layer of pure, testable modules (ranking, skill-gap analysis, roadmap generation, ATS auditing, assistant orchestration, portfolio verification); a Prisma ORM data layer over SQLite in development and PostgreSQL in production; and an optional AI provider layer (local Ollama or Google Gemini) that degrades gracefully to deterministic, clearly-labelled output when unavailable. Authentication uses bcrypt-hashed passwords and JWT session cookies protected by edge middleware, with every server action re-checking authorisation." },
      { type: "h2", text: "1.9  Organisation of the Report" },
      { type: "p", text: "Chapter 2 reviews existing systems and the research gap. Chapter 3 presents requirements and feasibility. Chapter 4 details system analysis and design, including architecture, database, API, and UML diagrams. Chapter 5 describes the implementation module by module. Chapter 6 documents testing and validation. Chapter 7 discusses results and limitations. Chapter 8 concludes and outlines future scope. References and appendices complete the report." },
    ],
  },
];

export const chapter2 = [
  // ── Page 11 ────────────────────────────────────────────────────────
  {
    page: 11,
    blocks: [
      { type: "chapter", text: "CHAPTER 2 — LITERATURE REVIEW AND EXISTING SYSTEMS" },
      { type: "h2", text: "2.1  Introduction" },
      { type: "p", text: "This chapter situates HireRank among existing approaches to resume screening, applicant tracking, skill assessment, and career guidance. It reviews publicly documented systems and technologies, identifies their limitations, and states the research gap the project addresses. Sources are official product documentation, published engineering writing, and open-source projects; no unpublished or invented citations are used." },
      { type: "h2", text: "2.2  Background Research" },
      { type: "p", text: "Automated resume screening has been studied for over a decade, with two persistent findings. First, keyword-overlap scoring is a weak proxy for job performance but a strong predictor of what recruiters notice, which is why it remains ubiquitous. Second, the opacity of scoring models is the principal source of both legal risk and candidate distrust. Contemporary platform guidance reflects this: Ashby's public policy states that “AI never ranks — a human always decides”, pairing analytics with PII redaction and third-party fairness audits. This project adopts that stance as a hard requirement." },
      { type: "h2", text: "2.3  Existing Approaches" },
      { type: "p", text: "Four families of existing systems were examined." },
      { type: "ol", items: [
        "Applicant-tracking systems (Lever, Greenhouse, Ashby). These excel at workflow — candidate nurturing, interview kits, scorecards, self-scheduling — and increasingly at analytics. Greenhouse structures evaluation around interview kits and knockout questions answered by humans. Their matching, where present, is typically a search-relevance ranking rather than an explained score.",
        "Resume-optimisation and ATS-scoring tools (Teal, Jobscan). These compare a resume against a specific job description and report a match percentage with matched and missing keyword lists, advising candidates to reach roughly 75% overlap while warning against keyword stuffing. They are explicitly framed as overlap estimates, not interview predictions. HireRank's job-page readiness analysis follows this model but adds evidence snippets and a gap-to-roadmap path.",
        "Skill-assessment and learning platforms (LinkedIn Learning). Role Guides and Skill Evaluations produce proficiency levels with course recommendations, demonstrating that candidates act on structured, level-based feedback. HireRank's five-status skill-gap taxonomy generalises this idea to arbitrary job descriptions.",
        "Open roadmap resources (roadmap.sh). Role- and skill-based roadmaps rendered as node graphs, with per-node explanations and curated links, demonstrate demand for structured learning paths. HireRank's roadmap engine generates the equivalent structure dynamically from a candidate's measured gaps.",
      ] },
    ],
  },
  // ── Page 12 ────────────────────────────────────────────────────────
  {
    page: 12,
    blocks: [
      { type: "h2", text: "2.4  Limitations of Traditional Systems" },
      { type: "ul", items: [
        "Opaque scoring: a single percentage with no decomposition cannot be audited or explained to a candidate.",
        "Candidate-side dead ends: rejection without a skill-level diagnosis leaves job seekers unable to improve.",
        "Fragmented tooling: ranking, preparation, resume authoring, and ATS checking typically live in separate products with separate accounts.",
        "Privacy and cost: hosted AI matching sends candidate data to third parties and introduces per-request costs; free tiers are rate-limited and unreliable for production use.",
        "Fairness risk: systems that ingest free-text resumes without constraints can inadvertently surface personal characteristics unless the pipeline is explicitly restricted.",
      ] },
      { type: "h2", text: "2.5  Review of Related Technologies" },
      { type: "p", text: "The implementation stack was selected for type safety, rendering performance, and operational simplicity. Next.js 15 provides the App Router, server components, server actions, and edge middleware. React 19 supplies the component model. TypeScript enforces the domain contracts. Tailwind CSS implements a token-based design system. Prisma ORM provides a typed data layer with SQLite for development and PostgreSQL for production. Zod validates every external input. jose implements JWT sessions at the edge; bcryptjs hashes passwords. pdfjs-dist and mammoth extract text from PDF and DOCX resumes. Vitest provides the test runner. Optional AI is accessed through local Ollama or the Google Gemini API, both behind a provider interface." },
      { type: "h2", text: "2.6  Comparison of Existing and Proposed Systems" },
      { type: "table", caption: "Table 2.1  Comparison of existing approaches and HireRank", fontSize: 8, pad: 3, headers: ["Capability", "ATS platforms", "Resume tools", "Learning platforms", "HireRank"], rows: [
        ["Explained score with evidence", "Partial (scorecards)", "No (percentage only)", "N/A", "Yes — breakdown + verbatim snippets"],
        ["Skill-gap diagnosis vs a job", "No", "Matched/missing keywords", "Role guides only", "Yes — five statuses + evidence"],
        ["Personalised preparation plan", "No", "No", "Generic paths", "Yes — roadmap with progress"],
        ["Resume authoring + ATS audit", "No", "Partial (optimiser)", "No", "Yes — builder, audit, PDF"],
        ["Career assistant", "No", "No", "No", "Yes — six modes, own-data scope"],
        ["Local-first AI option", "No", "No", "No", "Yes — Ollama/Gemini, honest fallback"],
      ] },
    ],
  },
  // ── Page 13 ────────────────────────────────────────────────────────
  {
    page: 13,
    blocks: [
      { type: "h2", text: "2.7  Research Gap" },
      { type: "p", text: "The reviewed systems each solve part of the problem. ATS platforms manage workflow but do not explain matching or guide candidates. Optimisation tools score overlap but stop at the percentage. Learning platforms teach skills but are not anchored to a specific job description or a specific resume. No examined system combines (a) an explainable, evidence-producing ranking engine, (b) automatic conversion of the resulting gaps into a personalised, trackable plan, (c) resume authoring and ATS auditing, and (d) a conversational assistant scoped to the user's own data with an honest offline mode. That combination is the gap this project targets." },
      { type: "h2", text: "2.8  Summary" },
      { type: "p", text: "Existing practice establishes both the value and the limits of automated matching: workflow automation is mature, overlap scoring is useful but shallow, and structured skill guidance changes candidate behaviour. What is missing is a single, transparent system that closes the loop from resume to ranking to diagnosis to preparation. The next chapter formalises the requirements such a system must satisfy." },
      { type: "spacer" },
      { type: "note", text: "Sources consulted for this chapter (full details in References): official documentation for Next.js, React, Prisma, Zod, jose, pdfjs-dist, mammoth, Vitest, Tailwind CSS, and recharts; public product documentation and engineering writing from Ashby, Greenhouse, Lever, Teal, Jobscan, LinkedIn Learning, Linear, and Stripe; and the open-source developer-roadmap project at roadmap.sh." },
    ],
  },
  // ── Page 14 (chapter overflow / comparison discussion) ─────────────
  {
    page: 14,
    blocks: [
      { type: "h2", text: "2.9  Analysis of Design Precedents" },
      { type: "p", text: "Beyond functional comparison, the project's interface language draws on documented design systems. Linear's published token structure — a stepped background ladder, a restrained text hierarchy, hairline borders for elevation on dark surfaces, and a narrow accent colour — informed the decision to ship a dark-first theme in which hierarchy is expressed through weight and colour rather than size. Stripe's guidance on typography (a single family, restrained radii, tight tracking on large headings) informed the pairing of Inter for interface text with a single serif display face for editorial headings." },
      { type: "p", text: "For conversational interfaces, current practice recommends an informative opening state, clickable suggested prompts, explicit streaming controls with a Stop action that preserves partial output, regeneration, conversation history grouped by date with automatic titles, and honest status disclosure. Each of these is implemented in the Career Copilot and is described in Chapter 5." },
      { type: "p", text: "For candidate-facing scoring, the reviewed tools consistently warn that match scores are overlap estimates rather than predictions of interview success, and that candidates should never add skills they do not possess. HireRank adopts both warnings verbatim in its interface copy, and its roadmap generator only ever recommends learning resources for skills the job actually requires." },
      { type: "spacer" },
      { type: "p", text: "Having established the landscape and the gap, the report turns to the requirements the system must satisfy and the feasibility of meeting them." },
    ],
  },
];