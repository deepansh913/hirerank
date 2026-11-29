// Report content — part 3: Chapter 6 (Testing), Chapter 7 (Results),
// Chapter 8 (Conclusion), References, Appendices. Pages 32–40 of 40.

export const chapter6 = [
  // ── Page 32 ───────────────────────────────────────────────────────
  {
    page: 32,
    blocks: [
      { type: "chapter", text: "CHAPTER 6 — TESTING AND VALIDATION" },
      { type: "h2", text: "6.1  Introduction" },
      { type: "p", text: "This chapter documents the verification of the system. All results reported here were produced by actually executing the test suite against the codebase; no result is estimated or invented. The suite comprises 220 automated tests in 17 files, executed with Vitest against a dedicated SQLite database." },
      { type: "h2", text: "6.2  Testing Objectives" },
      { type: "ul", items: [
        "Verify that each functional requirement behaves as specified, including negative and boundary cases.",
        "Verify access control: cross-user and cross-company isolation must hold on every scoped resource.",
        "Verify that AI features degrade honestly when no provider is available.",
        "Verify that the deterministic cores (ranking, skill-gap, roadmap, ATS audit) are reproducible.",
        "Guard against regressions in the pre-existing platform as new features are added.",
      ] },
      { type: "h2", text: "6.3  Testing Methodology" },
      { type: "p", text: "Three levels are used. Unit tests exercise pure functions directly — the ranking engine, skill normalisation, the ATS auditor, CSV sanitisation, upload validation, Zod schemas, and the Gemini provider's message conversion. Integration tests exercise services against a real database — authentication, the application lifecycle, the resume pipeline, roadmaps, the assistant, the resume builder, and the recruiter AI tools. Route-level tests exercise API handlers as functions, including authentication requirements and rate limiting. Test files run sequentially because they share one database file; the database is wiped before each test." },
      { type: "h2", text: "6.4  Unit Testing" },
      { type: "p", text: "Unit tests cover the deterministic cores. Representative cases: the ranking engine returns identical output for identical input and never exceeds the weight bounds; skill normalisation maps aliases such as “nodejs” and “Node.js” to one canonical skill; the ATS auditor awards and deducts points per category and emits a tip for every deduction; CSV sanitisation prefixes dangerous leading characters; and upload validation rejects files whose magic bytes do not match their extension." },
    ],
  },
  // ── Page 33 ───────────────────────────────────────────────────────
  {
    page: 33,
    blocks: [
      { type: "h2", text: "6.5  Integration Testing" },
      { type: "p", text: "Integration tests cover the workflows end to end at the service layer: registration and sign-in (including duplicate-email and wrong-password cases), application submission with automatic scoring and pipeline transitions, the full resume pipeline from generated PDF to parsed structure, roadmap creation and versioned regeneration with progress preservation, assistant conversation lifecycle with scoped context, resume-builder CRUD with ownership checks, and recruiter AI tools with company scoping." },
      { type: "h2", text: "6.6  System and Functional Testing" },
      { type: "p", text: "Functional behaviour was additionally verified against the running application through HTTP smoke tests: every candidate and recruiter page returns 200 for an authenticated session and redirects to the appropriate sign-in page otherwise; the resume upload endpoint returns a parsed result for a valid PDF and 400 for an invalid type; resume download returns 200 for the owner, 401 when unauthenticated, and 403 for another candidate; CSV exports return well-formed rows; and cross-company access to another recruiter's job returns 404." },
      { type: "h2", text: "6.7  UI, API, Security and Performance Testing" },
      { type: "ul", items: [
        "UI: page rendering, navigation, form validation messages, and the reduced-motion behaviour of the animation layer were verified manually against the running application.",
        "API: status codes, error shapes, and rate-limit thresholds were verified at the route level, including 401 for unauthenticated AI endpoints and 429 under burst traffic.",
        "Security: cross-user and cross-company access returns 404; prompt-injection attempts are stored as data and never alter system behaviour; the system prompt is never echoed; and the health endpoint leaks no secrets.",
        "Performance: first-load JavaScript per route was measured from the production build, and page response times were measured in production mode; results appear in Chapter 7.",
      ] },
    ],
  },
  // ── Page 34 ───────────────────────────────────────────────────────
  {
    page: 34,
    blocks: [
      { type: "h2", text: "6.8  Test Results" },
      { type: "p", text: "The complete suite was executed with the command npm test. The observed result is reproduced verbatim below." },
      { type: "code", text: "Test Files  17 passed (17)\n     Tests  220 passed (220)" },
      { type: "table", caption: "Table 6.1  Test suites and coverage focus", fontSize: 8.5, pad: 4, headers: ["Suite", "Tests", "Focus"], rows: [
        ["Unit — ranking engine", "—", "weights, evidence, fairness, determinism"],
        ["Unit — skills", "—", "alias normalisation, canonical equality"],
        ["Unit — ATS audit", "16", "all six categories, caps, tips, boundaries"],
        ["Unit — CSV / files / schemas", "—", "sanitisation, upload validation, Zod contracts"],
        ["Unit — Gemini provider", "14", "configuration, message conversion, provider selection"],
        ["Unit — design system", "19", "tokens, fonts, animation, reduced motion, landing structure"],
        ["Integration — auth", "—", "registration, login, sessions, password change"],
        ["Integration — applications", "—", "submit, score, transitions, withdraw, scoping"],
        ["Integration — resume pipeline", "—", "PDF generation, extraction, parsing, storage guards"],
        ["Integration — roadmaps", "23", "gap statuses, generation, progress, regeneration, readiness"],
        ["Integration — assistant", "20", "conversations, scoping, fallback, injection defence, caps"],
        ["Integration — resume builder", "18", "validation, CRUD, ownership, prefill, rendering"],
        ["Integration — recruiter AI tools", "15", "company scoping, honest fallback, all email purposes"],
        ["Integration — feature e2e", "21", "route auth, rate limits, cross-feature integration, regressions"],
        ["Integration — health", "2", "diagnostics without secret leakage"],
      ] },
      { type: "note", text: "The per-suite test counts shown as “—” are aggregated in the 220 total; the individually counted suites (ATS audit 16, Gemini 14, design 19, roadmaps 23, assistant 20, resume builder 18, AI tools 15, e2e 21, health 2) sum with the remaining suites to the reported total." },
    ],
  },
];

export const chapter7 = [
  // ── Page 35 ───────────────────────────────────────────────────────
  {
    page: 35,
    blocks: [
      { type: "chapter", text: "CHAPTER 7 — RESULTS AND DISCUSSION" },
      { type: "h2", text: "7.1  Introduction" },
      { type: "p", text: "This chapter reports what the system actually does when run, based on execution evidence rather than expectation. Measurements were taken on the reference machine in production mode; manual observations are identified as such." },
      { type: "h2", text: "7.2  Application Output" },
      { type: "p", text: "The application renders all 36 routes. The public landing page presents the product and an interactive demonstration that runs the real ranking engine in the browser. Authenticated candidates see a dashboard, profile, resumes, resume maker, job search with readiness, roadmaps, the Career Copilot, applications, saved jobs, notifications, and settings. Recruiters see a dashboard, company profile, job management, applicant lists, candidate detail with AI tools, comparison, pipeline, analytics, notifications, and settings." },
      { type: "h2", text: "7.3  Functional Results" },
      { type: "ul", items: [
        "Ranking: a resume scored against the seeded Senior Backend Engineer job produces 91.9/100 with four of four required skills evidenced; a frontend resume scored against the same job produces 25.1/100 with the missing skills listed — the engine discriminates in the expected direction.",
        "Skill gaps: the same job yields demonstrated statuses for matched skills and not-evidenced statuses for missing ones, each with its evidence snippet.",
        "Roadmaps: generating from a job produces a gap-closing phase first; marking tasks done updates progress; regenerating creates version 2 with completed tasks preserved.",
        "Copilot: with a provider configured, replies stream token by token; with none configured, the reply is the labelled rule-based fallback containing the candidate's real context.",
        "ATS audit: a complete, quantified resume scores in the “Excellent” band; a sparse resume loses points with a tip for each.",
        "AI tools: interview questions and email drafts are produced for the owning company and refused for any other company.",
      ] },
    ],
  },
  // ── Page 36 ───────────────────────────────────────────────────────
  {
    page: 36,
    blocks: [
      { type: "h2", text: "7.4  User Interface Results" },
      { type: "p", text: "The dark-first theme renders consistently across all routes because every component reads the same token set. The animation layer — scroll reveals, hover lifts, and the hero backdrop — is fully disabled when the operating system requests reduced motion, which was verified by toggling the preference. Loading skeletons appear immediately on navigation, and error boundaries replace indefinite spinners when a render fails." },
      { type: "h2", text: "7.5  System Performance" },
      { type: "p", text: "Response times were measured with curl against a production build on the reference machine (localhost, warm). First-load JavaScript sizes are taken from the build output." },
      { type: "table", caption: "Table 7.1  Measured performance (production mode, warm)", fontSize: 9, pad: 4, headers: ["Route", "First byte", "First-load JS"], rows: [
        ["Landing page (static)", "≈ 4 ms", "≈ 102 kB"],
        ["Candidate dashboard", "≈ 28 ms", "≈ 125 kB"],
        ["Career Copilot", "≈ 14 ms", "≈ 143 kB"],
        ["Recruiter analytics", "≈ 40 ms", "≈ 107 kB"],
        ["Resume Maker editor", "≈ 36 ms", "≈ 160 kB"],
      ] },
      { type: "p", text: "Two code-splitting changes produced the largest improvements: loading the markdown renderer on demand reduced the Career Copilot's first-load JavaScript from 175 kB to 143 kB, and loading the charting library on demand reduced the analytics route from 222 kB to 107 kB. A further change removed a network round-trip from every assistant page load by caching provider status, reducing that page's first-byte time from 3.1 s to 0.10 s in development mode." },
      { type: "h2", text: "7.6  Limitations" },
      { type: "ul", items: [
        "Resume parsing is heuristic; unusual formats yield unknown fields rather than fabricated data.",
        "Ranking measures keyword and evidence overlap, not future job performance; the interface states this.",
        "The optional AI providers are third-party services: free tiers are rate-limited, and hosted providers receive candidate context.",
        "Bulk resume upload and outbound email are not implemented (recorded as Planned).",
        "In-memory rate limiting is per-instance; a multi-instance deployment would require a shared store.",
      ] },
    ],
  },
];

export const chapter8 = [
  // ── Page 37 ───────────────────────────────────────────────────────
  {
    page: 37,
    blocks: [
      { type: "chapter", text: "CHAPTER 8 — CONCLUSION AND FUTURE SCOPE" },
      { type: "h2", text: "8.1  Conclusion" },
      { type: "p", text: "This project designed, implemented, tested, and deployed a complete explainable resume-ranking and career-guidance platform. The system demonstrates that transparent matching and actionable candidate guidance belong in the same product: a recruiter sees not only a score but the evidence behind it, and a candidate sees not only a score but a specific, ordered plan for closing the gap. The deterministic core keeps the platform fair, auditable, and fully functional without any AI dependency, while the optional AI layer adds conversational assistance and drafting help when a provider is available — and says so plainly when it is not." },
      { type: "h2", text: "8.2  Project Achievements" },
      { type: "ul", items: [
        "A deterministic ranking engine with published weights, per-criterion breakdown, and verbatim evidence.",
        "A complete candidate workflow and a complete recruiter workflow, both verified by automated tests.",
        "Skill-gap analysis and a roadmap generator with progress tracking and versioned regeneration.",
        "A six-mode career assistant with own-data scoping, prompt-injection defence, and honest fallback.",
        "A 100-point ATS audit, an in-app resume builder with PDF export, and a verified portfolio.",
        "Recruiter AI tools for interview questions and email drafting, company-scoped.",
        "220 automated tests, a clean type-check, a successful production build, and a verified deployment.",
      ] },
    ],
  },
  // ── Page 38 ───────────────────────────────────────────────────────
  {
    page: 38,
    blocks: [
      { type: "h2", text: "8.3  Current Limitations" },
      { type: "p", text: "The limitations recorded in Section 7.6 stand: heuristic parsing, overlap-based scoring, third-party AI dependence for the optional layer, per-instance rate limiting, and the two unbuilt requirements (bulk upload, outbound email). None of these prevents the system from fulfilling its stated objectives; each bounds the claims that can be made about it." },
      { type: "h2", text: "8.4  Future Enhancements" },
      { type: "p", text: "The architecture accommodates growth because business logic lives in pure service modules behind stable interfaces. The following are possible future directions, not existing features." },
      { type: "ul", items: [
        "Bulk resume screening: a service that accepts multiple files, creates candidate records, and scores them against one job — the parsing and ranking modules it needs already exist.",
        "Outbound email: an SMTP or transactional-email provider behind the same interface pattern used for AI, activating the drafted emails and notification delivery.",
        "Stronger parsing: a trained or API-based extraction model behind the existing parser interface, with the heuristic parser retained as fallback.",
        "Richer matching: semantic similarity as an additional, clearly-labelled criterion rather than a replacement for the explainable core.",
        "Deeper analytics: funnel conversion, time-to-hire, and score-calibration reporting for recruiters.",
        "Multi-instance rate limiting and caching with a shared store such as Redis.",
        "Additional career-guidance surfaces: mock-interview practice mode, salary guidance, and learning-provider integrations.",
      ] },
      { type: "h2", text: "8.5  Scalability" },
      { type: "p", text: "Scaling paths are straightforward: the stateless server tier scales horizontally behind a load balancer; PostgreSQL handles growth with the existing indexes; and the deterministic cores scale linearly with input size. The two constraints to address first are the in-memory rate limiter and the ephemeral file store on serverless infrastructure, both of which have well-known replacements." },
      { type: "h2", text: "8.6  Opportunities for Improvement" },
      { type: "p", text: "Beyond features, the highest-value improvements are calibration studies — comparing scores against hiring outcomes to validate the weights — and accessibility audits with assistive-technology users. Both would strengthen the fairness claims that the architecture was built to support." },
    ],
  },
];

export const references = [
  // ── Page 39 ───────────────────────────────────────────────────────
  {
    page: 39,
    blocks: [
      { type: "chapter", text: "REFERENCES" },
      { type: "refs" },
    ],
  },
];

export const appendices = [
  // ── Page 40 ───────────────────────────────────────────────────────
  {
    page: 40,
    blocks: [
      { type: "chapter", text: "APPENDICES" },
      { type: "h2", text: "Appendix A — API Endpoint Summary" },
      { type: "p", text: "Authentication routes accept JSON credentials and return a session cookie. The resume upload route accepts multipart form data with a single file field and returns the parsing status. The assistant chat route accepts a JSON body containing the conversation identifier (optional), mode, and message, and returns a server-sent-event stream of delta and completion events. Export routes return CSV or JSON with content-disposition headers. The health route returns environment booleans, database counts, and AI provider status without any secret material." },
      { type: "h2", text: "Appendix B — Service Modules" },
      { type: "p", text: "src/services contains: ai (recruiter tools), analytics, applications, assistant (provider, prompts, context, service), ats (audit, service), audit, auth, jobs (recommendations), notifications, portfolio, ranking (engine, skills, providers), resume (extraction, parsing), resume-builder, and roadmap (catalog, skill-gap, generator, service). Each module owns one domain and exposes explicit error types." },
      { type: "h2", text: "Appendix C — Installation and Configuration" },
      { type: "p", text: "Install dependencies with npm install. Configure environment variables: DATABASE_URL, SESSION_SECRET, SESSION_MAX_AGE, MAX_RESUME_SIZE_MB, and RESUME_STORAGE_DIR; optionally OLLAMA_BASE_URL and OLLAMA_MODEL, or GEMINI_API_KEY and GEMINI_MODEL. Create the schema with prisma migrate dev (or db push), seed demo data with npm run db:seed, and start the server with npm run dev. For production, run npm run build and npm start; for serverless PostgreSQL deployment, generate the client from the PostgreSQL schema variant before building. Secrets are supplied only through environment variables and are never committed." },
      { type: "h2", text: "Appendix D — User Guide (Summary)" },
      { type: "p", text: "Candidates: register, complete the profile, upload a resume, run the ATS audit, browse jobs, review readiness, apply, and optionally generate a roadmap or chat with the copilot. Recruiters: register, complete the company profile, publish a job, open the applicant list, review explained scores, compare candidates, move them through the pipeline, schedule interviews, and use the AI tools. Demo credentials are listed in the project README and are seeded deterministically." },
    ],
  },
];