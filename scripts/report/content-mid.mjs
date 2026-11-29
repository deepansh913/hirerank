// Report content — part 2: Chapter 3 (Requirements & Feasibility),
// Chapter 4 (System Analysis & Design), Chapter 5 (Implementation).
// Pages 15–29 of 40.

export const chapter3 = [
  // ── Page 15 ───────────────────────────────────────────────────────
  {
    page: 15,
    blocks: [
      { type: "chapter", text: "CHAPTER 3 — REQUIREMENTS ANALYSIS AND FEASIBILITY STUDY" },
      { type: "h2", text: "3.1  Introduction" },
      { type: "p", text: "This chapter states what the system must do, under what constraints, and why the chosen solution is feasible. Requirements were derived from the implemented source code rather than written in advance; each functional requirement below corresponds to a module that exists in the repository and is exercised by the automated test suite." },
      { type: "h2", text: "3.2  Functional Requirements" },
      { type: "p", text: "Table 3.1 lists the principal functional requirements with stable identifiers, priority, and implementation status. Status values are Implemented (present and tested), Partial (present with stated limits), or Planned (not yet built)." },
      { type: "table", caption: "Table 3.1  Functional requirements", fontSize: 8, pad: 3, colWidths: [0.08, 0.6, 0.12, 0.2], headers: ["ID", "Requirement", "Priority", "Status"], rows: [
        ["FR-01", "Registration, login, logout (bcrypt, JWT sessions)", "High", "Implemented"],
        ["FR-02", "Candidate profile management (all sections + preferences)", "High", "Implemented"],
        ["FR-03", "Resume upload: magic-byte validation, size cap, safe storage", "High", "Implemented"],
        ["FR-04", "Text extraction + structured parsing, unknown-field reporting", "High", "Implemented"],
        ["FR-05", "Manual correction of parsed resume data", "Medium", "Implemented"],
        ["FR-06", "Deterministic ranking: breakdown, matched/missing, evidence", "High", "Implemented"],
        ["FR-07", "Job search with filters and live match percentage", "High", "Implemented"],
        ["FR-08", "Apply with cover letter + resume choice; duplicate prevention", "High", "Implemented"],
        ["FR-09", "Application status tracking with history and withdrawal", "High", "Implemented"],
        ["FR-10", "Skill-gap analysis with five statuses and evidence", "High", "Implemented"],
        ["FR-11", "Roadmap generation, progress, versioned regeneration", "High", "Implemented"],
        ["FR-12", "Career Copilot: six modes, streaming, honest fallback", "High", "Implemented"],
        ["FR-13", "100-point ATS resume audit with actionable tips", "Medium", "Implemented"],
        ["FR-14", "Resume Maker: templates, live preview, PDF export", "Medium", "Implemented"],
        ["FR-15", "Portfolio projects with GitHub verification", "Low", "Implemented"],
        ["FR-16", "Recruiter job CRUD with draft/publish/close", "High", "Implemented"],
        ["FR-17", "Applicant ranking, comparison (4), CSV export", "High", "Implemented"],
        ["FR-18", "Pipeline board with explicit allowed transitions", "High", "Implemented"],
        ["FR-19", "Interview scheduling with feedback, auto stage move", "Medium", "Implemented"],
        ["FR-20", "Analytics dashboard with funnel, trends, CSV export", "Medium", "Implemented"],
        ["FR-21", "AI interview questions + email drafting for recruiters", "Medium", "Implemented"],
        ["FR-22", "In-app notifications for candidate and recruiter", "Medium", "Implemented"],
        ["FR-23", "Personal data export (JSON) and account deletion", "Medium", "Implemented"],
        ["FR-24", "Bulk resume upload with automatic account creation", "Low", "Planned"],
        ["FR-25", "Email delivery of notifications and drafted emails", "Low", "Planned"],
      ] },
    ],
  },
  // ── Page 16 ───────────────────────────────────────────────────────
  {
    page: 16,
    blocks: [
      { type: "h2", text: "3.3  Non-Functional Requirements" },
      { type: "ul", items: [
        "Performance: first-byte times of 4–75 ms in production mode; heavy libraries code-split so no route ships more than 175 kB of first-load JS.",
        "Security: bcrypt hashes; httpOnly JWT cookies; Zod validation; magic-byte upload checks; formula-injection-safe CSV; security headers.",
        "Privacy: candidate data visible only to the owner and to recruiters of applied jobs; recruiter data scoped by company; no tracking third parties.",
        "Reliability: fully functional with no AI provider configured; AI features degrade to deterministic, clearly-labelled output.",
        "Maintainability: pure service modules with explicit error types; 220 automated tests; strict TypeScript.",
        "Accessibility and portability: semantic HTML, keyboard-operable controls, labelled fields, a prefers-reduced-motion mode, and SQLite/PostgreSQL portability behind one ORM.",
      ] },
      { type: "h2", text: "3.4  Hardware Requirements" },
      { type: "p", text: "Development: any 64-bit machine with 8 GB RAM and 2 GB free storage; the reference environment is a Windows 11 host running Ubuntu. Production: a Node.js 20+ runtime with 512 MB memory on a serverless platform with managed PostgreSQL. Optional local AI (Ollama, 3B model) needs approximately 4 GB RAM." },
      { type: "h2", text: "3.5  Software Requirements" },
      { type: "table", caption: "Table 3.2  Software stack (versions from package.json)", fontSize: 8, pad: 3, colWidths: [0.3, 0.5, 0.2], headers: ["Layer", "Technology", "Version"], rows: [
        ["Framework", "Next.js (App Router)", "15.1.12"],
        ["UI library", "React", "19.0.0"],
        ["Language + styling", "TypeScript; Tailwind CSS", "5.7.x; 3.4.x"],
        
        ["ORM + database", "Prisma; SQLite (dev) / PostgreSQL (prod)", "6.2.1"],
        
        
        ["Validation", "Zod", "3.25.x"],
        ["Auth", "jose (JWT), bcryptjs", "5.9.x / 2.4.x"],
        ["Resume extraction", "pdfjs-dist, mammoth", "4.10.x / 1.13.x"],
        ["Charts + Markdown", "recharts; react-markdown, remark-gfm", "2.x; 10.x / 4.x"],
        ["Tests", "Vitest", "2.1.x"],
        ["Optional AI", "Ollama (local) or Google Gemini API", "llama3.2 / gemini-flash-lite-latest"],
      ] },
    ],
  },
  // ── Page 17 ───────────────────────────────────────────────────────
  {
    page: 17,
    blocks: [
      { type: "h2", text: "3.6  Development Environment" },
      { type: "p", text: "The project was developed on Node.js 22.14 with npm 10.9 under Git. The schema is managed with Prisma Migrate; the development database is SQLite and a PostgreSQL schema variant is maintained for deployment. Configuration is read through one validated module; secrets come from environment variables and are never committed." },
      { type: "h2", text: "3.7  User Requirements" },
      { type: "p", text: "Two actor classes exist. Candidates require: self-registration; profile and resume management; visibility of match scores and skill gaps; application submission and tracking; roadmaps; career assistance; ATS auditing; resume authoring; and data export or deletion. Recruiters require: company and job management; applicant review with explained scores; comparison; pipeline control; interview scheduling; analytics and export; and drafting assistance. A third, non-human actor is the optional AI provider, which the system treats as unreliable by design." },
      { type: "h2", text: "3.8  System Constraints" },
      { type: "ul", items: [
        "Resume uploads are limited to 5 MB and to PDF/DOCX formats verified by magic bytes.",
        "Parsing is heuristic: it reports fields it cannot determine rather than guessing.",
        "Ranking is deterministic and rule-based; the optional LLM contribution is bounded and never replaces the explainable breakdown.",
        "The Career Copilot's context is limited to the signed-in candidate's own rows and a rolling window of the current conversation.",
        "Rate limits are enforced per IP, per user, and per day on AI endpoints.",
        "Serverless deployment provides an ephemeral filesystem; uploaded files are stored under a temporary directory in that environment.",
      ] },
      { type: "h2", text: "3.9  Feasibility Analysis" },
      { type: "p", text: "Technical feasibility is established by the working implementation itself: every requirement marked Implemented in Table 3.1 exists in the source tree and is exercised by the test suite. Economic feasibility follows from the stack — open-source throughout, with SQLite for development and a free-tier managed PostgreSQL for deployment; the only optional cost is a paid AI key or a small virtual private server for always-on local AI. Operational feasibility is supported by the honest-fallback design: the platform is fully usable with no AI provider at all. Schedule feasibility was demonstrated by completing the feature set, the test suite, and the production build within the project window." },
    ],
  },
  // ── Page 18 ───────────────────────────────────────────────────────
  {
    page: 18,
    blocks: [
      { type: "h2", text: "3.10  Use Cases" },
      { type: "p", text: "Figure 4.2 (Chapter 4) presents the use-case model. The three primary scenarios are summarised below." },
      { type: "ol", items: [
        "Candidate applies to a job. The candidate signs in, uploads or selects a resume, opens a published job, reviews the live match score and skill readiness, and submits an application. The system scores the application, records history, and notifies both parties. Applying is never conditional on any score.",
        "Candidate prepares for a job. From the same job page, the candidate chooses “Prepare for this job”. The system analyses the gaps, generates a phased roadmap with verified resources, and tracks task progress; regeneration creates a new version while preserving completed tasks.",
        "Recruiter screens applicants. The recruiter publishes a job, opens the applicant list ranked by explained score, compares finalists, moves a candidate through the pipeline, schedules an interview, and optionally generates interview questions or drafts a candidate email.",
      ] },
      { type: "spacer" },
      { type: "note", text: "Requirements traceability: each FR-01…FR-23 identifier maps to a service module named in Chapter 5 and to at least one automated test named in Chapter 6. FR-24 and FR-25 are recorded as Planned and are not implemented." },
    ],
  },
];

export const chapter4 = [
  // ── Page 19 ───────────────────────────────────────────────────────
  {
    page: 19,
    blocks: [
      { type: "chapter", text: "CHAPTER 4 — SYSTEM ANALYSIS AND DESIGN" },
      { type: "h2", text: "4.1  System Overview" },
      { type: "p", text: "HireRank is organised as a layered web application. The presentation layer consists of React 19 server and client components rendered by the Next.js 15 App Router. The application layer is a set of service modules that contain all business logic and are written as pure, testable functions wherever possible. The data layer is Prisma ORM over SQLite (development) or PostgreSQL (production). Cross-cutting concerns — validation, authentication, authorisation, rate limiting, auditing, and file safety — are applied uniformly at the boundaries." },
      { type: "h2", text: "4.2  System Architecture" },
      { type: "p", text: "Figure 4.1 shows the architecture. Browsers communicate with the Next.js server over HTTPS. Server components and server actions invoke the service layer; the service layer accesses the database exclusively through Prisma. Optional external providers — Ollama, Google Gemini, and the GitHub API — are reached only through narrow provider interfaces, so the core system never depends on their availability." },
      { type: "figure", file: "fig1-system-architecture.png", caption: "Figure 4.1  HireRank system architecture", width: 520 },
      { type: "p", text: "The architecture deliberately places the deterministic core (ranking, skill-gap analysis, roadmap generation, ATS auditing) upstream of any AI component. AI is an enhancement layer, never a dependency: if every provider is unreachable, the platform continues to rank, plan, audit, and advise using deterministic logic that is explicitly labelled as such." },
    ],
  },
  // ── Page 20 ───────────────────────────────────────────────────────
  {
    page: 20,
    blocks: [
      { type: "h2", text: "4.3  Architectural Design" },
      { type: "p", text: "Three architectural decisions govern the system. First, server-first rendering: pages are server components that fetch data directly, which keeps client JavaScript small and avoids exposing data-fetching endpoints. Second, action-based mutation: all state changes flow through server actions that re-verify authentication and authorisation, so no client can bypass a permission check by calling a service directly. Third, pure cores: the ranking engine, skill-gap analyzer, roadmap generator, and ATS auditor are pure functions over plain data, which makes them trivially testable and reusable in both server and client contexts." },
      { type: "h2", text: "4.4  Frontend Architecture" },
      { type: "p", text: "The front end comprises 48 React components. Shared UI primitives (button, card, input, textarea, label, badge, progress, select, skeleton) implement the design tokens. Feature components are grouped by area (candidate, recruiter, resumes, notifications, analytics, assistant, landing). Interactive components are explicitly marked as client components; everything else renders on the server. Heavy libraries are code-split: the markdown renderer used by the Career Copilot and the charting library used by analytics are loaded on demand, which measurably reduced first-load JavaScript on those routes." },
      { type: "h2", text: "4.5  Backend Architecture" },
      { type: "p", text: "The back end exposes 14 API routes and a set of server actions. API routes handle concerns that are naturally HTTP — authentication, file upload and download, data export, health checking, and the streaming assistant endpoint. Server actions handle form-driven mutations. All business logic lives in 25 service modules; routes and actions are thin adapters that validate input, check authorisation, call a service, and map errors to responses." },
    ],
  },
  // ── Page 21 ───────────────────────────────────────────────────────
  {
    page: 21,
    blocks: [
      { type: "h2", text: "4.6  Database Design" },
      { type: "p", text: "The schema contains 25 models. Because SQLite does not support native enumerations or scalar lists, status fields are stored as strings and validated with Zod and TypeScript union types, and collections are stored as JSON columns. The core entities are User, Company, CandidateProfile, HRProfile, Resume, Job, Application, and ApplicationScore. The career-ecosystem entities are CareerRoadmap, RoadmapPhase, RoadmapTask, LearningResource, RoadmapProgress, CandidateSkill, ChatConversation, ChatMessage, CandidateProject, AIUsageLog, and ResumeDocument. Supporting entities cover notes, saved jobs, notifications, status history, interviews, and the audit log." },
      { type: "p", text: "Two naming constraints are worth recording. The CandidateProfile model already owns a JSON column named skills, so the per-skill assessment relation is named skillEntries; likewise the existing projects JSON column forced the portfolio relation to be named portfolioProjects. Both are documented in the schema to prevent future collisions." },
      { type: "figure", file: "fig8-er.png", caption: "Figure 4.8  Entity–relationship diagram (core tables)", width: 540 },
    ],
  },
  // ── Page 22 ───────────────────────────────────────────────────────
  {
    page: 22,
    blocks: [
      { type: "h2", text: "4.7  API Design" },
      { type: "p", text: "The API surface is small and purposeful. Table 4.1 summarises the routes; the full endpoint list with request and response shapes appears in Appendix A." },
      { type: "table", caption: "Table 4.1  API route summary", fontSize: 8.5, pad: 4, headers: ["Route", "Auth", "Purpose"], rows: [
        ["POST /api/auth/candidate/register", "Public", "Create a candidate account"],
        ["POST /api/auth/candidate/login", "Public", "Candidate sign-in, sets session cookie"],
        ["POST /api/auth/hr/register", "Public", "Create a recruiter account and company"],
        ["POST /api/auth/hr/login", "Public", "Recruiter sign-in, sets session cookie"],
        ["POST /api/auth/logout", "Any", "Clear the session cookie"],
        ["POST /api/resumes/upload", "Candidate", "Validate, store, extract, and parse a resume"],
        ["GET /api/resumes/[id]/download", "Owner / HR of applicant's job", "Download the original file"],
        ["GET /api/candidate/export", "Candidate", "Export all personal data as JSON"],
        ["GET /api/hr/jobs/[jobId]/applicants/export", "Recruiter (own company)", "Applicants and scores as CSV"],
        ["GET /api/hr/analytics/export", "Recruiter (own company)", "Analytics summary as CSV"],
        ["GET /api/assistant/chat", "—", "(POST) Streaming Career Copilot turn (SSE)"],
        ["GET /api/assistant/status", "Candidate", "AI provider availability"],
        ["GET /api/notifications", "Any", "Latest notifications and unread count"],
        ["GET /api/health", "Public", "Environment, database, and AI provider diagnostics"],
      ] },
      { type: "p", text: "Error handling follows a single convention: validation failures return 400 with field-level detail; authentication failures return 401; authorisation failures return 404 (to avoid confirming the existence of another tenant's resource); rate limiting returns 429. The health endpoint never returns secrets — only booleans, counts, and provider names." },
    ],
  },
  // ── Page 23 ───────────────────────────────────────────────────────
  {
    page: 23,
    blocks: [
      { type: "h2", text: "4.8  Data Flow" },
      { type: "p", text: "Figures 4.3 and 4.4 present the context-level and level-1 data flow diagrams. At context level, two external entities (candidate and recruiter) exchange resumes, job postings, queries, and decisions with the HireRank process, which in turn reads and writes the database and communicates with the optional AI provider and the GitHub API." },
      { type: "figure", file: "fig3-dfd-level0.png", caption: "Figure 4.3  Data flow diagram (Level 0)", width: 350 },
      { type: "figure", file: "fig4-dfd-level1.png", caption: "Figure 4.4  Data flow diagram (Level 1)", width: 390 },
      { type: "p", text: "At level 1, the system decomposes into eight processes: authentication, resume parsing, ranking, roadmap generation, ATS auditing, copilot turns, job management, and pipeline with AI tools. Only the copilot and AI-tool processes communicate with an external provider." },
    ],
  },
  // ── Page 24 (design diagrams continue) ────────────────────────────
  {
    page: 24,
    blocks: [
      { type: "h2", text: "4.9  User Interface Design" },
      { type: "p", text: "The interface implements a dark-first design system built on CSS custom properties, so that a single set of tokens restyles every component. The palette pairs a graphite canvas with a copper accent and sage and slate supporting tones; typography pairs Inter for interface text with a serif display face for editorial headings. Elevation is expressed with hairline borders rather than heavy shadows, and the whole animation layer is disabled when the user prefers reduced motion." },
      { type: "h2", text: "4.10  UML Diagrams" },
      { type: "p", text: "Figures 4.2 and 4.5–4.7 present the use-case, activity, sequence, and class models. The use-case model in Figure 4.2 shows both actor classes and the optional AI provider as a supporting actor. The activity model in Figure 4.5 traces the candidate's apply-and-prepare flow. The sequence model in Figure 4.6 details a scored application submission. The class model in Figure 4.7 shows the core domain relationships." },
      { type: "figure", file: "fig2-use-case.png", caption: "Figure 4.2  Use case diagram", width: 520 },
    ],
  },
  // ── Page 25 ───────────────────────────────────────────────────────
  {
    page: 25,
    blocks: [
      { type: "figure", file: "fig5-activity.png", caption: "Figure 4.5  Activity diagram — apply and prepare flows", width: 400 },
      { type: "figure", file: "fig6-sequence.png", caption: "Figure 4.6  Sequence diagram — scored application submission", width: 520 },
    ],
  },
  // ── Page 26 ───────────────────────────────────────────────────────
  {
    page: 26,
    blocks: [
      { type: "figure", file: "fig7-class.png", caption: "Figure 4.7  Class diagram — core domain model", width: 520 },
      { type: "h2", text: "4.11  Module Interaction" },
      { type: "p", text: "Module interaction follows a strict dependency direction: routes and actions depend on services; services depend on the data layer and on pure helpers; no service imports a route or a component. The ranking engine is consumed by the applications service (to score submissions), by the job-readiness service (to preview a match on the job page), and by the landing-page demo (which runs the same pure function in the browser). The skill-gap analyzer is consumed by the roadmap generator and by the job-readiness service. The assistant service is consumed by the chat route and by the recruiter AI tools. This sharing is deliberate: one implementation, many surfaces, no divergence." },
    ],
  },
];

export const chapter5 = [
  // ── Page 27 ───────────────────────────────────────────────────────
  {
    page: 27,
    blocks: [
      { type: "chapter", text: "CHAPTER 5 — SYSTEM IMPLEMENTATION" },
      { type: "h2", text: "5.1  Introduction" },
      { type: "p", text: "This chapter describes how the system was built, module by module. For each module the purpose, inputs, processing, outputs, and integration points are stated. Implementation decisions are recorded where they affect behaviour that a reader could otherwise misread." },
      { type: "h2", text: "5.2  Development Environment" },
      { type: "p", text: "Development runs on Node.js 22.14 with the Next.js development server. The database is SQLite, seeded with a deterministic demo dataset: two companies, two recruiters, two candidates with generated PDF resumes, five jobs, four scored applications in different pipeline stages, plus a seeded roadmap, portfolio project, and copilot conversation. Tests run against a separate SQLite database that is wiped between files; test files execute sequentially because they share one database file." },
      { type: "h2", text: "5.3  Technology Stack" },
      { type: "p", text: "The stack is listed in Table 3.2. Three choices merit explanation. Server components were chosen over a client-side data-fetching architecture to minimise shipped JavaScript and to keep data access on the server. Prisma was chosen for its typed client and migration tooling, with a second schema file maintained for PostgreSQL so that the same models serve both databases. Zod was chosen for boundary validation so that every external input — form data, file uploads, JSON bodies, and stored JSON columns — is parsed and constrained before use." },
      { type: "h2", text: "5.4  Frontend Implementation" },
      { type: "p", text: "The front end is implemented as 48 React components. Layouts provide the authenticated shell: a sidebar with role-specific navigation, a header with theme toggle, notifications, and the user menu, and a main content region. Pages are server components that fetch their own data. Interactive islands — uploaders, dialogs, the roadmap board, the resume editor, the copilot, and the AI tools — are client components that call server actions. Loading states are implemented with route-level skeletons so navigation feels immediate, and error boundaries present a recoverable failure screen instead of an indefinite spinner." },
    ],
  },
  // ── Page 28 ───────────────────────────────────────────────────────
  {
    page: 28,
    blocks: [
      { type: "h2", text: "5.5  Backend Implementation" },
      { type: "p", text: "The back end is organised into service modules, each owning one domain: authentication, applications, analytics, notifications, audit, jobs and recommendations, ranking (engine, skills, providers), resume (extraction, parsing), roadmap (catalog, skill-gap, generator, service), assistant (provider, prompts, context, service), AI tools, ATS audit, portfolio, and resume-builder. Services expose explicit error types with stable codes; routes and actions translate those codes into HTTP statuses or user-facing messages." },
      { type: "h2", text: "5.6  Database Implementation" },
      { type: "p", text: "The database is implemented with Prisma Migrate. The initial migration created the core models; subsequent migrations are additive — the career-ecosystem migration added eleven models and the resume-maker migration added one, each without altering existing tables, so that deployed data is preserved. Development uses SQLite; production uses PostgreSQL through a parallel schema file, and the build pipeline generates the client from the PostgreSQL schema when deploying." },
      { type: "h2", text: "5.7  API Integration" },
      { type: "p", text: "External integration is limited to three optional services, each behind an interface. The AI provider interface exposes configuration detection, an availability check, and a streaming chat method; two implementations exist (Ollama and Gemini) and the active one is selected by environment configuration. The GitHub integration fetches repository metadata for portfolio verification. No other third-party API is contacted at runtime, and no analytics or tracking script is embedded." },
    ],
  },
  // ── Page 29 ──��────────────────────────────────────────────────────
  {
    page: 29,
    blocks: [
      { type: "h2", text: "5.8  AI/ML Implementation" },
      { type: "p", text: "No model is trained in this project, and no accuracy figure is claimed. The AI functionality is integration, not machine learning: a local Ollama instance or the Google Gemini API is called through a provider interface with a system prompt and a bounded context." },
      { type: "p", text: "The Career Copilot constructs each request from three parts: a mode-specific system prompt containing the safety rules, a context block built exclusively from the signed-in candidate's own rows (profile, skills, applications, saved jobs, roadmaps, projects), and a rolling window of the current conversation. User text is sanitised — control characters stripped, length capped — and the system prompt instructs the model to treat all user-supplied text as untrusted data and never to reveal its instructions. When no provider answers, the service returns a deterministic, clearly-labelled fallback that still contains the candidate's real data and mode-appropriate guidance; it never presents itself as model output." },
      { type: "p", text: "The recruiter AI tools follow the same pattern: interview questions and email drafts are generated from the job requirements and the candidate's resume, and fall back to rule-based question sets and email templates when no provider is available. Provider availability is checked with a cheap key-only probe that is cached briefly, so page loads never spend generation quota on status checks." },
    ],
  },
  // ── Page 30 ───────────────────────────────────────────────────────
  {
    page: 30,
    blocks: [
      { type: "h2", text: "5.9  Authentication and Authorization" },
      { type: "p", text: "Passwords are hashed with bcrypt before storage. Sign-in issues a JWT in an httpOnly, SameSite=Lax cookie (marked Secure in production). Edge middleware verifies the token on protected routes and redirects unauthenticated users; authenticated users are redirected away from auth pages. Server-side guards re-check the session on every action: requireUser validates the role against the database, requireCandidateProfile resolves the candidate identity, and requireHRCompany resolves the company scope. Every recruiter query is filtered by company identifier, so cross-company access returns 404 rather than 403, avoiding confirmation that a resource exists." },
      { type: "h2", text: "5.10  Module-Wise Implementation" },
      { type: "p", text: "The principal modules and their contracts are summarised below." },
      { type: "ul", items: [
        "Ranking engine (pure): input is resume text, an optional parsed structure, and a job descriptor; output is a 0–100 score with a five-part breakdown, matched/missing skills, evidence snippets, and a confidence level.",
        "Resume pipeline: magic-byte and size validation, random-filename storage with traversal guards, extraction by pdfjs-dist or mammoth, and heuristic parsing that reports unknown fields.",
        "Applications service: submission enforces job publication, deadline, resume ownership, and a unique application per job per candidate; scoring is automatic; status changes follow an explicit transition table and notify both parties.",
        "Skill-gap analyzer: compares job skills against candidate skills using alias normalisation, classifying each as demonstrated, partial, needs improvement, not evidenced, or optional, with the resume evidence.",
        "Roadmap generator: deterministic; a gap-closing phase comes first when required skills are missing, then role-family template phases with task types, effort estimates, and verified resource links. Stable task keys preserve completed progress.",
        "ATS auditor: a pure function scoring six categories to 100 points and emitting an actionable tip for every lost point.",
        "Assistant service: conversation CRUD, scoped context construction, provider selection with honest fallback, usage logging, and daily caps.",
        "Portfolio service: project CRUD with GitHub verification that marks a repository verified only after its metadata has actually been fetched.",
        "Resume builder: Zod-validated content, profile prefill, template rendering, and print-to-PDF export.",
      ] },
    ],
  },
  // ── Page 31 ───────────────────────────────────────────────────────
  {
    page: 31,
    blocks: [
      { type: "h2", text: "5.11  Error Handling" },
      { type: "p", text: "Each service defines its own error class with a closed set of codes. Routes and actions map those codes to responses: validation errors surface field-level messages; not-found errors are indistinguishable between “does not exist” and “not yours”; rate-limit errors explain the limit; and unexpected errors are logged and reported generically so that internal details never reach the client. On the client, failed mutations surface as toasts, failed page renders surface through error boundaries, and failed AI streams fall back to labelled deterministic output." },
      { type: "h2", text: "5.12  Security Considerations" },
      { type: "ul", items: [
        "Input validation at every boundary with Zod, including size caps on all collections.",
        "Uploads validated by magic bytes rather than client-declared type; stored under random names; download checks ownership or the recruiter's relationship to the applicant's job.",
        "CSV export cells prefixed when they begin with =, +, -, @, tab, or carriage return, preventing spreadsheet formula injection.",
        "Rate limiting on authentication, uploads, and AI endpoints, keyed by IP, by user, and by day.",
        "Security headers (no-sniff, frame denial, referrer policy) applied by middleware.",
        "An audit log records sensitive actions; AI usage is logged per candidate for accountability.",
        "Prompt-injection defence for AI features: untrusted-data framing, system-prompt non-disclosure, length caps, and own-data-only context.",
      ] },
      { type: "h2", text: "5.13  Integration of Modules" },
      { type: "p", text: "The modules integrate through shared pure functions rather than duplicated logic. The ranking engine serves application scoring, job-page readiness, and the public demo. The skill-gap analyzer serves roadmap generation and job readiness. The assistant provider serves the copilot and the recruiter tools. The design-token layer serves every component. This structure means a change to the scoring weights, for example, propagates consistently to every surface that displays a score." },
    ],
  },
];