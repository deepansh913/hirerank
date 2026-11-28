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
