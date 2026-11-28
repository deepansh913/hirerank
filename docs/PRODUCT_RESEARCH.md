# HireRank Product Research — Premium AI Career & Recruitment Ecosystem

**Date:** 2026-11-28
**Scope:** research that drives the five master-prompt features (career roadmaps, Career Copilot chatbot, premium design, job-to-roadmap, learning/portfolio engine). Every product claim below was checked against the live web on 2026-11-28; resource URLs in the roadmap catalog were fetched individually and only URLs that returned real content are embedded in the product (see "Verified resource catalog").

---

## 1. Career roadmap products

### roadmap.sh (kamranahmedse)
- **What it is:** role- and skill-based roadmaps (backend, frontend, DevOps, …) rendered as node graphs. Content lives in the open repo `github.com/kamranahmedse/developer-roadmap` under `roadmaps/<slug>/content/<topic>@<node-id>.md`.
- **Patterns observed:**
  - Node colors encode meaning: recommended (purple), alternative (green), optional (grey). Beginner variants via `?r=...`.
  - Clicking a node opens a short paragraph (1 brief) plus a small set of curated links (≤ 8), best-practices checklists, question sets, and project ideas. There is also an AI tutor per roadmap.
  - Honest positioning: "a map, not a textbook" — resources are pointers, not full courses.
- **Source URLs:** https://roadmap.sh , https://github.com/kamranahmedse/developer-roadmap
- **Adopted in HireRank:** colored status semantics on roadmap nodes/tasks; click-to-select node → detail panel; curated, *verified* resource links per task (we verify each URL at build time of the catalog, not at runtime); phases instead of a free-form graph (simpler, mobile-friendly, still visual); explicit "optional" marking.
- **Rejected:** embedding roadmap.sh content wholesale (licensing/attribution burden); a full drag-to-pan/zoom canvas graph (accessibility + mobile cost) — we keep a structured phase board with colored nodes and a detail panel instead.

## 2. ATS / recruitment platforms (what candidates and recruiters expect)

### Lever (lever.co)
- CRM-style candidate nurturing, self-scheduling interviews, clean UI.
- **Adopted:** clear next-steps after every candidate action (apply → confirmation + what happens next); status visibility so candidates are never "ghosted".

### Ashby (ashbyhq.com)
- Analytics-heavy; public policy: **"AI never ranks — a human always decides"**; PII redaction; third-party fairness audits (FairNow).
- **Adopted:** HireRank already follows this — scores are explainable decision-support with evidence snippets, never an automated reject. We keep and surface that positioning.

### Greenhouse (greenhouse.io)
- Interview kits and scorecards; knockout questions are answered by humans, not auto-rejects.
- **Adopted:** structured, human-owned decisions; pipeline stages with explicit allowed transitions (already implemented in HireRank's `STATUS_TRANSITIONS`).

### Candidate-application UX best practices (industry consensus)
- One-page apply, job description visible beside the form, instant confirmation + next steps, automatic status updates, mobile-first, ≤ 8 fields on the first screen.
- **Adopted:** "Apply Now" is never gated behind roadmap completion; application confirmation already shows status; job page shows the JD beside actions.

## 3. Resume ↔ job match scoring

### Teal / Jobscan
- Match score **against a specific job description**; matched/missing keyword lists; ~75% often cited as a strong target; hard skills weighted first; never keyword-stuff; only list skills you truly have; live score while editing. ATS scores are overlap estimates, not interview predictions.
- **Adopted:** HireRank's `rankResume` already produces a 0–100 score with a per-criterion breakdown, matched/missing skills and verbatim evidence snippets. New: the score + a **skill readiness analysis** is shown on the job page itself, plus a "Prepare for This Job" action that turns the gap into a roadmap. We never block applying on the score.

## 4. Learning platforms

### LinkedIn Learning
- Learning paths, 39 prebuilt Role Guides, 42 Skill Evaluations that produce a proficiency level (beginner/intermediate/advanced) plus course recommendations, chapter quizzes, certificates, exercise files.
- **Adopted:** proficiency-style skill statuses (we use demonstrated / partial / needs improvement / not evidenced / optional) and per-skill resource recommendations.
- **Rejected:** certificates as a ranking signal (paywalled, gameable) — HireRank never scores on certificates.

## 5. Job boards

### Wellfound (wellfound.com)
- Startup jobs with salary + equity upfront, saved searches and alerts, rich filters, direct-to-founder apply.
- **Adopted:** salary visibility toggle already exists on jobs; saved jobs + notifications already exist.

## 6. Design language (Linear / Stripe)

- **Linear tokens:** background ladder `#08090a / #0f1011 / #141516 / #191a1b`, text `#f7f8f8 / #d0d6e0 / #8a8f98 / #62666d`, brand indigo `#5e6ad2`, Inter optical weights 400/510/590/680, sidebar 220–230 px with 28 px rows.
- **Stripe:** single font family (Söhne), radii ≤ 6 px, negative tracking on large headings, no uppercase button labels, no second display font.
- **General premium rules:** design tokens; ONE UI font family; 4 px spacing grid; type ratio ≈ 1.25; hierarchy via weight + color, not size; 60/30/10 color restraint; on dark themes elevation via hairline borders; radius scale 4/6/8/12/16.
- **Adopted:** dark-first premium theme, Inter as the single UI font + Instrument Serif for display headings only (editorial accent), hairline borders, restrained copper accent, 4 px grid, radius scale. Palette decision below.
- **Source URLs:** https://linear.app , https://stripe.com

## 7. AI chat UX (2026 patterns)

- Informative opening message listing capabilities; suggested prompts as clickable buttons; progressive disclosure; do **not** autoscroll to the end of a streaming reply; Stop replaces Send while streaming; regenerate; buffer partial markdown; history sidebar grouped by date with auto-titles (~50 chars from the first message) and delete control; reply states submitted/streaming/done/failed/rate-limited; Stop keeps the partial reply; announce status to screen readers without per-token announcements.
- **Adopted in Career Copilot:** sidebar conversation list grouped by date, auto-titles, 6 explicit modes with suggested prompts, streaming with Stop/Regenerate/Copy, explicit "AI offline — rule-based guidance" state (never pretend to be an LLM when Ollama is unreachable), per-user rate limits and daily caps, conversation CRUD.

## 8. Palette decision

Three palettes were specified. **Chosen: C — Graphite & Copper.**

| Token | Hex | Role |
|---|---|---|
| Graphite `#202329` | background | app canvas |
| Paper `#F4F2ED` | foreground | text on dark |
| Copper `#B77B54` | primary / accent | CTAs, active states, focus ring |
| Sage `#858C70` | secondary | success/positive accents |
| Slate `#737B86` | muted | secondary text, borders |

Rationale: dark-first graphite reads "premium tool" (Linear-like), copper is distinctive vs. the indigo/blue defaults of most SaaS, and the sage/slate pair gives semantic colors without a rainbow. Implemented as the existing HSL CSS variables so every current component restyles automatically; both `:root` and `.dark` map to the same dark values (the product ships dark-first).

**Typography:** Inter (UI, weights 400–700) via `next/font/google`; Instrument Serif (display headings only, italic accents) via `next/font/google`. Type scale ratio ≈ 1.25.

## 9. Verified resource catalog (embedded in roadmap tasks)

All URLs below were fetched on 2026-11-28 and returned real content. `redis.io/docs/latest/` could **not** be verified through our fetch tool (empty response twice) and is therefore **excluded** — we only ship links we verified.

| Key | Title | URL | Kind |
|---|---|---|---|
| mdn-js | MDN — JavaScript guide | https://developer.mozilla.org/en-US/docs/Web/JavaScript | DOCS |
| mdn-learn | MDN — Learn web development | https://developer.mozilla.org/en-US/docs/Learn_web_development | COURSE (free) |
| freecodecamp | freeCodeCamp curriculum | https://www.freecodecamp.org/learn | COURSE (free) |
| roadmap-backend | roadmap.sh — Backend developer | https://roadmap.sh/backend | GUIDE |
| roadmap-frontend | roadmap.sh — Frontend developer | https://roadmap.sh/frontend | GUIDE |
| roadmap-devops | roadmap.sh — DevOps | https://roadmap.sh/devops | GUIDE |
| python-tutorial | Python 3 official tutorial | https://docs.python.org/3/tutorial/ | DOCS |
| fastapi-tutorial | FastAPI tutorial | https://fastapi.tiangolo.com/tutorial/ | DOCS |
| postgres-docs | PostgreSQL official tutorial | https://www.postgresql.org/docs/current/tutorial.html | DOCS |
| postgres-tutorial | PostgreSQL Tutorial | https://www.postgresqltutorial.com | GUIDE |
| docker-getstarted | Docker — Get started | https://docs.docker.com/get-started/ | DOCS |
| react-learn | React — Learn React | https://react.dev/learn | DOCS |
| ts-handbook | TypeScript Handbook | https://www.typescriptlang.org/docs/handbook/intro.html | DOCS |
| nextjs-docs | Next.js documentation | https://nextjs.org/docs | DOCS |
| system-design-primer | System Design Primer (GitHub) | https://github.com/donnemartin/system-design-primer | REPO |
| leetcode | LeetCode problem set | https://leetcode.com/problemset/ | TOOL |
| onet | O*NET OnLine (career research) | https://www.onetonline.org | TOOL |
| sqlbolt | SQLBolt — Learn SQL | https://sqlbolt.com | COURSE (free) |
| git-book | Pro Git book | https://git-scm.com/book/en/v2 | BOOK (free) |
| javascript-info | The Modern JavaScript Tutorial | https://javascript.info | BOOK (free) |
| coursera | Coursera | https://www.coursera.org | PAID |
| cs50 | Harvard CS50 | https://cs50.harvard.edu | COURSE (free) |
| owasp-top10 | OWASP Top Ten | https://owasp.org/www-project-top-ten/ | DOCS |

## 10. Security / fairness rules adopted for the new features

- Chat context is **scoped to the signed-in candidate's own data only**; cross-user access returns 404. Prompt-injection defense: user text is treated as untrusted data, system prompt is never revealed, message length capped, all AI output persisted and auditable via `AIUsageLog`.
- Rate limiting on all new endpoints (IP + per-user + daily cap). No fabricated AI: when Ollama is unreachable the copilot says so and gives deterministic rule-based guidance.
- Roadmap resources are only marked `verified` when the URL was actually fetched and returned content (catalog is verified at authoring time; `verifiedAt` recorded).
- Portfolio GitHub links are marked `verified` **only** when repository metadata was actually fetched from the GitHub API; otherwise `verified = false`.
- `prefers-reduced-motion` disables all landing-page animations.
- No fabricated logos, testimonials or statistics anywhere on the landing page; the interactive demo runs the **real** `rankResume` engine in the browser.
