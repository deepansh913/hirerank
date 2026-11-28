// Roadmap content catalog.
//
// EVERY resource URL below was fetched on 2026-11-28 and returned real content
// (see docs/PRODUCT_RESEARCH.md §9). redis.io could not be verified and is
// deliberately excluded. Resources are only ever marked verified=true because
// they were actually fetched — never assumed.

import type { CatalogResource, GeneratedPhase, RoleFamily } from "@/lib/types";

export const VERIFIED_AT = "2026-11-28";

export const RESOURCES: Record<string, CatalogResource> = {
  "mdn-js": { key: "mdn-js", title: "MDN — JavaScript guide", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript", provider: "MDN", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "mdn-learn": { key: "mdn-learn", title: "MDN — Learn web development", url: "https://developer.mozilla.org/en-US/docs/Learn_web_development", provider: "MDN", kind: "COURSE", verified: true, verifiedAt: VERIFIED_AT },
  "freecodecamp": { key: "freecodecamp", title: "freeCodeCamp curriculum", url: "https://www.freecodecamp.org/learn", provider: "freeCodeCamp", kind: "COURSE", verified: true, verifiedAt: VERIFIED_AT },
  "roadmap-backend": { key: "roadmap-backend", title: "roadmap.sh — Backend developer", url: "https://roadmap.sh/backend", provider: "roadmap.sh", kind: "GUIDE", verified: true, verifiedAt: VERIFIED_AT },
  "roadmap-frontend": { key: "roadmap-frontend", title: "roadmap.sh — Frontend developer", url: "https://roadmap.sh/frontend", provider: "roadmap.sh", kind: "GUIDE", verified: true, verifiedAt: VERIFIED_AT },
  "roadmap-devops": { key: "roadmap-devops", title: "roadmap.sh — DevOps", url: "https://roadmap.sh/devops", provider: "roadmap.sh", kind: "GUIDE", verified: true, verifiedAt: VERIFIED_AT },
  "python-tutorial": { key: "python-tutorial", title: "Python 3 official tutorial", url: "https://docs.python.org/3/tutorial/", provider: "Python Software Foundation", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "fastapi-tutorial": { key: "fastapi-tutorial", title: "FastAPI tutorial", url: "https://fastapi.tiangolo.com/tutorial/", provider: "FastAPI", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "postgres-docs": { key: "postgres-docs", title: "PostgreSQL official tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html", provider: "PostgreSQL Global Development Group", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "postgres-tutorial": { key: "postgres-tutorial", title: "PostgreSQL Tutorial", url: "https://www.postgresqltutorial.com", provider: "PostgreSQL Tutorial", kind: "GUIDE", verified: true, verifiedAt: VERIFIED_AT },
  "docker-getstarted": { key: "docker-getstarted", title: "Docker — Get started", url: "https://docs.docker.com/get-started/", provider: "Docker", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "react-learn": { key: "react-learn", title: "React — Learn React", url: "https://react.dev/learn", provider: "React", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "ts-handbook": { key: "ts-handbook", title: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html", provider: "Microsoft", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "nextjs-docs": { key: "nextjs-docs", title: "Next.js documentation", url: "https://nextjs.org/docs", provider: "Vercel", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
  "system-design-primer": { key: "system-design-primer", title: "System Design Primer (GitHub)", url: "https://github.com/donnemartin/system-design-primer", provider: "donnemartin", kind: "REPO", verified: true, verifiedAt: VERIFIED_AT },
  "leetcode": { key: "leetcode", title: "LeetCode problem set", url: "https://leetcode.com/problemset/", provider: "LeetCode", kind: "TOOL", verified: true, verifiedAt: VERIFIED_AT },
  "onet": { key: "onet", title: "O*NET OnLine — career research", url: "https://www.onetonline.org", provider: "U.S. Department of Labor", kind: "TOOL", verified: true, verifiedAt: VERIFIED_AT },
  "sqlbolt": { key: "sqlbolt", title: "SQLBolt — Learn SQL", url: "https://sqlbolt.com", provider: "SQLBolt", kind: "COURSE", verified: true, verifiedAt: VERIFIED_AT },
  "git-book": { key: "git-book", title: "Pro Git book", url: "https://git-scm.com/book/en/v2", provider: "Git", kind: "BOOK", verified: true, verifiedAt: VERIFIED_AT },
  "javascript-info": { key: "javascript-info", title: "The Modern JavaScript Tutorial", url: "https://javascript.info", provider: "javascript.info", kind: "BOOK", verified: true, verifiedAt: VERIFIED_AT },
  "coursera": { key: "coursera", title: "Coursera (paid courses)", url: "https://www.coursera.org", provider: "Coursera", kind: "PAID", verified: true, verifiedAt: VERIFIED_AT },
  "cs50": { key: "cs50", title: "Harvard CS50", url: "https://cs50.harvard.edu", provider: "Harvard University", kind: "COURSE", verified: true, verifiedAt: VERIFIED_AT },
  "owasp-top10": { key: "owasp-top10", title: "OWASP Top Ten", url: "https://owasp.org/www-project-top-ten/", provider: "OWASP Foundation", kind: "DOCS", verified: true, verifiedAt: VERIFIED_AT },
};

/** Canonical skill -> curated resource keys for gap-closing tasks. */
export const SKILL_RESOURCES: Record<string, string[]> = {
  JavaScript: ["mdn-js", "javascript-info"],
  TypeScript: ["ts-handbook", "mdn-js"],
  Python: ["python-tutorial", "cs50"],
  SQL: ["sqlbolt", "postgres-docs"],
  PostgreSQL: ["postgres-docs", "postgres-tutorial", "sqlbolt"],
  MySQL: ["sqlbolt", "postgres-tutorial"],
  SQLite: ["sqlbolt"],
  MongoDB: ["roadmap-backend"],
  Redis: ["roadmap-backend"],
  "Node.js": ["roadmap-backend", "mdn-js"],
  Express: ["roadmap-backend"],
  NestJS: ["roadmap-backend"],
  FastAPI: ["fastapi-tutorial"],
  Django: ["roadmap-backend"],
  Flask: ["roadmap-backend"],
  "Spring Boot": ["roadmap-backend"],
  ".NET": ["roadmap-backend"],
  React: ["react-learn", "roadmap-frontend"],
  "Next.js": ["nextjs-docs", "react-learn"],
  Vue: ["roadmap-frontend"],
  Angular: ["roadmap-frontend"],
  HTML: ["mdn-learn", "freecodecamp"],
  CSS: ["mdn-learn", "freecodecamp"],
  "Tailwind CSS": ["mdn-learn", "roadmap-frontend"],
  "REST APIs": ["mdn-js", "roadmap-backend"],
  GraphQL: ["roadmap-backend"],
  Docker: ["docker-getstarted", "roadmap-devops"],
  Kubernetes: ["roadmap-devops"],
  AWS: ["roadmap-devops"],
  Azure: ["roadmap-devops"],
  "Google Cloud": ["roadmap-devops"],
  "CI/CD": ["roadmap-devops"],
  Terraform: ["roadmap-devops"],
  Linux: ["roadmap-devops", "freecodecamp"],
  "System Design": ["system-design-primer"],
  Microservices: ["system-design-primer"],
  "Distributed Systems": ["system-design-primer"],
  Testing: ["roadmap-backend", "roadmap-frontend"],
  Jest: ["roadmap-frontend"],
  Vitest: ["roadmap-frontend"],
  Cypress: ["roadmap-frontend"],
  Playwright: ["roadmap-frontend"],
  "Machine Learning": ["python-tutorial", "cs50"],
  "Deep Learning": ["python-tutorial"],
  Pandas: ["python-tutorial"],
  NumPy: ["python-tutorial"],
  "Data Analysis": ["python-tutorial", "sqlbolt"],
  "Data Structures": ["leetcode"],
  Algorithms: ["leetcode"],
  Git: ["git-book"],
  "GitHub Actions": ["roadmap-devops"],
  Security: ["owasp-top10"],
  OWASP: ["owasp-top10"],
  OAuth: ["owasp-top10"],
  JWT: ["owasp-top10"],
  Android: ["roadmap-frontend", "react-learn"],
  iOS: ["roadmap-frontend"],
  "React Native": ["react-learn", "roadmap-frontend"],
  Flutter: ["roadmap-frontend"],
  default: ["roadmap-backend", "freecodecamp"],
};

// ── Role family detection ───────────────────────────────────────────────

const FAMILY_KEYWORDS: Record<Exclude<RoleFamily, "generic">, string[]> = {
  backend: ["backend", "back-end", "back end", "api", "server-side", "server side", "node", "django", "flask", "fastapi", "spring", "rails", "microservice", "rest"],
  frontend: ["frontend", "front-end", "front end", "react", "ui engineer", "web developer", "css", "next.js", "vue", "angular"],
  devops: ["devops", "sre", "site reliability", "infrastructure", "kubernetes", "docker", "platform engineer", "cloud engineer", "terraform"],
  data: ["data engineer", "data scientist", "machine learning", "ml engineer", "analytics", "etl", "pandas", "data analyst", "business intelligence"],
  mobile: ["mobile", "android", "ios", "flutter", "react native", "swift", "kotlin"],
};

export function detectRoleFamily(text: string): RoleFamily {
  const lower = text.toLowerCase();
  let best: Exclude<RoleFamily, "generic"> | null = null;
  let bestHits = 0;
  for (const [family, keywords] of Object.entries(FAMILY_KEYWORDS) as [Exclude<RoleFamily, "generic">, string[]][]) {
    const hits = keywords.filter((k) => lower.includes(k)).length;
    if (hits > bestHits) {
      bestHits = hits;
      best = family;
    }
  }
  return best ?? "generic";
}

// ── Role templates ──────────────────────────────────────────────────────
// Deterministic, hand-authored phases. Task keys are stable so progress
// survives versioned regeneration.

type TemplateTask = {
  title: string;
  description: string;
  kind: GeneratedPhase["tasks"][number]["kind"];
  estimatedHours: number;
  resourceKeys: string[];
};

type TemplatePhase = Omit<GeneratedPhase, "key" | "tasks"> & { tasks: TemplateTask[] };

const BACKEND: TemplatePhase[] = [
  {
    title: "Foundations", description: "Language fundamentals, HTTP and version control.", targetWeeks: 3,
    tasks: [
      { title: "JavaScript & TypeScript fundamentals", description: "Types, async/await, modules, error handling. Build small scripts to practice.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["mdn-js", "ts-handbook", "javascript-info"] },
      { title: "HTTP, REST and JSON", description: "Methods, status codes, headers, designing clean REST endpoints.", kind: "LEARN", estimatedHours: 8, resourceKeys: ["mdn-js", "roadmap-backend"] },
      { title: "Git workflows", description: "Branching, rebasing, pull requests, writing useful commit messages.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book"] },
    ],
  },
  {
    title: "Backend core", description: "Runtime, databases and API design.", targetWeeks: 5,
    tasks: [
      { title: "Node.js runtime & async patterns", description: "Event loop, streams, promises, worker threads.", kind: "LEARN", estimatedHours: 14, resourceKeys: ["roadmap-backend", "mdn-js"] },
      { title: "SQL & PostgreSQL", description: "Schema design, indexes, joins, transactions, query tuning.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["sqlbolt", "postgres-docs", "postgres-tutorial"] },
      { title: "API design & validation", description: "Resource modeling, input validation, error responses, versioning.", kind: "PRACTICE", estimatedHours: 10, resourceKeys: ["fastapi-tutorial", "roadmap-backend"] },
    ],
  },
  {
    title: "Production skills", description: "Containers, automation and system design.", targetWeeks: 4,
    tasks: [
      { title: "Containers with Docker", description: "Images, Dockerfile, compose, volumes, networking.", kind: "LEARN", estimatedHours: 10, resourceKeys: ["docker-getstarted"] },
      { title: "CI/CD pipelines", description: "Automated test + build + deploy on every push.", kind: "PRACTICE", estimatedHours: 8, resourceKeys: ["roadmap-devops"] },
      { title: "System design fundamentals", description: "Load balancing, caching, queues, databases at scale.", kind: "LEARN", estimatedHours: 16, resourceKeys: ["system-design-primer"] },
    ],
  },
  {
    title: "Proof & interview prep", description: "Ship something and practice.", targetWeeks: 4,
    tasks: [
      { title: "Testing: unit, integration, e2e", description: "Write tests that catch regressions before users do.", kind: "PRACTICE", estimatedHours: 10, resourceKeys: ["roadmap-backend"] },
      { title: "Build & ship a portfolio project", description: "A deployed API with tests, CI and a README — link it in your profile.", kind: "PROJECT", estimatedHours: 24, resourceKeys: ["roadmap-backend", "nextjs-docs"] },
      { title: "Algorithms & interview practice", description: "Data structures and common patterns, timed.", kind: "ASSESSMENT", estimatedHours: 16, resourceKeys: ["leetcode"] },
      { title: "Web security basics", description: "OWASP Top 10: injection, auth, secrets, headers.", kind: "READ", estimatedHours: 6, resourceKeys: ["owasp-top10"] },
    ],
  },
];

const FRONTEND: TemplatePhase[] = [
  {
    title: "Web foundations", description: "HTML, CSS, JavaScript from the ground up.", targetWeeks: 4,
    tasks: [
      { title: "HTML, CSS & the web platform", description: "Semantic HTML, flexbox/grid, responsive layouts, accessibility basics.", kind: "LEARN", estimatedHours: 14, resourceKeys: ["mdn-learn", "freecodecamp"] },
      { title: "JavaScript deep dive", description: "Closures, prototypes, event loop, fetch, promises.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["javascript-info", "mdn-js"] },
      { title: "Git workflows", description: "Branching, PRs, clean history.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book"] },
    ],
  },
  {
    title: "React & TypeScript core", description: "Component model, hooks, types.", targetWeeks: 5,
    tasks: [
      { title: "React fundamentals", description: "Components, props, state, hooks, effects — build 3 small apps.", kind: "LEARN", estimatedHours: 16, resourceKeys: ["react-learn"] },
      { title: "TypeScript in practice", description: "Generics, utility types, typing props and API responses.", kind: "LEARN", estimatedHours: 10, resourceKeys: ["ts-handbook"] },
      { title: "Next.js app router", description: "Routing, server components, data fetching, deployment.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["nextjs-docs"] },
    ],
  },
  {
    title: "Ecosystem & quality", description: "Testing, styling systems, performance.", targetWeeks: 3,
    tasks: [
      { title: "Testing React apps", description: "Unit + component + e2e tests.", kind: "PRACTICE", estimatedHours: 10, resourceKeys: ["roadmap-frontend", "react-learn"] },
      { title: "Performance & accessibility", description: "Core Web Vitals, lazy loading, ARIA, keyboard navigation.", kind: "LEARN", estimatedHours: 8, resourceKeys: ["mdn-learn"] },
    ],
  },
  {
    title: "Proof & interview prep", description: "Ship a portfolio and practice.", targetWeeks: 4,
    tasks: [
      { title: "Build & ship a portfolio project", description: "A polished, deployed app with a public repo.", kind: "PROJECT", estimatedHours: 24, resourceKeys: ["roadmap-frontend", "nextjs-docs"] },
      { title: "Algorithms & interview practice", description: "Timed problem solving.", kind: "ASSESSMENT", estimatedHours: 12, resourceKeys: ["leetcode"] },
    ],
  },
];

const DEVOPS: TemplatePhase[] = [
  {
    title: "Foundations", description: "Linux, networking, scripting.", targetWeeks: 4,
    tasks: [
      { title: "Linux & shell scripting", description: "Filesystem, processes, permissions, bash scripting.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["roadmap-devops", "freecodecamp"] },
      { title: "Networking basics", description: "TCP/IP, DNS, HTTP, TLS, load balancers.", kind: "LEARN", estimatedHours: 8, resourceKeys: ["roadmap-devops", "system-design-primer"] },
      { title: "Git & collaboration", description: "Branching strategies for infra repos.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book"] },
    ],
  },
  {
    title: "Containers", description: "Docker in depth.", targetWeeks: 3,
    tasks: [
      { title: "Docker fundamentals", description: "Images, layers, multi-stage builds, compose.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["docker-getstarted"] },
      { title: "Containerize an app end-to-end", description: "Take a real service and run it in containers locally.", kind: "PROJECT", estimatedHours: 10, resourceKeys: ["docker-getstarted"] },
    ],
  },
  {
    title: "Orchestration & cloud", description: "Kubernetes and cloud platforms.", targetWeeks: 5,
    tasks: [
      { title: "Kubernetes fundamentals", description: "Pods, services, deployments, ingress, config.", kind: "LEARN", estimatedHours: 16, resourceKeys: ["roadmap-devops"] },
      { title: "Cloud platform basics", description: "Compute, storage, IAM, networking on one major cloud.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["roadmap-devops"] },
      { title: "Infrastructure as Code", description: "Terraform or Pulumi: versioned, reviewable infra.", kind: "PRACTICE", estimatedHours: 10, resourceKeys: ["roadmap-devops"] },
    ],
  },
  {
    title: "Automation & proof", description: "CI/CD, monitoring, interview prep.", targetWeeks: 4,
    tasks: [
      { title: "CI/CD for infrastructure", description: "Plan → apply pipelines with tests and approvals.", kind: "PRACTICE", estimatedHours: 10, resourceKeys: ["roadmap-devops"] },
      { title: "Ship a platform project", description: "Deploy an app to a cluster with CI/CD and monitoring.", kind: "PROJECT", estimatedHours: 20, resourceKeys: ["roadmap-devops", "docker-getstarted"] },
      { title: "Algorithms & interview practice", description: "Timed problem solving.", kind: "ASSESSMENT", estimatedHours: 10, resourceKeys: ["leetcode"] },
      { title: "Security basics", description: "Secrets management, OWASP Top 10 for infra.", kind: "READ", estimatedHours: 6, resourceKeys: ["owasp-top10"] },
    ],
  },
];

const DATA: TemplatePhase[] = [
  {
    title: "Foundations", description: "Python and SQL.", targetWeeks: 4,
    tasks: [
      { title: "Python fundamentals", description: "Syntax, data structures, functions, modules, virtualenvs.", kind: "LEARN", estimatedHours: 14, resourceKeys: ["python-tutorial", "cs50"] },
      { title: "SQL for analysis", description: "Joins, aggregations, window functions, query tuning.", kind: "LEARN", estimatedHours: 10, resourceKeys: ["sqlbolt", "postgres-docs"] },
      { title: "Git workflows", description: "Branching, PRs, notebooks vs scripts.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book"] },
    ],
  },
  {
    title: "Data engineering core", description: "Modeling, warehousing, pipelines.", targetWeeks: 5,
    tasks: [
      { title: "Data modeling & warehousing", description: "Star schemas, normalization, slowly changing dimensions.", kind: "LEARN", estimatedHours: 10, resourceKeys: ["postgres-tutorial", "postgres-docs"] },
      { title: "ETL / ELT pipelines", description: "Build a pipeline that ingests, transforms and loads data reliably.", kind: "PROJECT", estimatedHours: 14, resourceKeys: ["python-tutorial", "fastapi-tutorial"] },
    ],
  },
  {
    title: "Analytics & ML basics", description: "Exploratory analysis and first models.", targetWeeks: 5,
    tasks: [
      { title: "Exploratory data analysis", description: "Pandas/NumPy, cleaning, visualization, storytelling with data.", kind: "PRACTICE", estimatedHours: 12, resourceKeys: ["python-tutorial"] },
      { title: "Intro to machine learning", description: "Train/eval split, overfitting, a first scikit-learn model.", kind: "LEARN", estimatedHours: 14, resourceKeys: ["python-tutorial", "cs50"] },
    ],
  },
  {
    title: "Proof & interview prep", description: "Portfolio project and practice.", targetWeeks: 4,
    tasks: [
      { title: "Ship an end-to-end data project", description: "Public dataset → pipeline → dashboard, with a README.", kind: "PROJECT", estimatedHours: 20, resourceKeys: ["cs50", "python-tutorial"] },
      { title: "SQL & algorithms practice", description: "Timed SQL and coding problems.", kind: "ASSESSMENT", estimatedHours: 12, resourceKeys: ["leetcode", "sqlbolt"] },
      { title: "Research the roles you want", description: "Use O*NET to compare real role requirements.", kind: "READ", estimatedHours: 2, resourceKeys: ["onet"] },
    ],
  },
];

const MOBILE: TemplatePhase[] = [
  {
    title: "Foundations", description: "JavaScript/TypeScript and Git.", targetWeeks: 3,
    tasks: [
      { title: "JavaScript & TypeScript", description: "Types, async, modules.", kind: "LEARN", estimatedHours: 12, resourceKeys: ["mdn-js", "ts-handbook"] },
      { title: "Git workflows", description: "Branching, PRs.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book"] },
    ],
  },
  {
    title: "Mobile core", description: "Cross-platform frameworks and native basics.", targetWeeks: 6,
    tasks: [
      { title: "React Native or Flutter", description: "Components, navigation, state management — build 2 small apps.", kind: "LEARN", estimatedHours: 18, resourceKeys: ["react-learn", "roadmap-frontend"] },
      { title: "Mobile platform essentials", description: "App lifecycle, storage, networking, push notifications.", kind: "LEARN", estimatedHours: 10, resourceKeys: ["mdn-js", "roadmap-frontend"] },
    ],
  },
  {
    title: "Quality & release", description: "Testing and store deployment.", targetWeeks: 3,
    tasks: [
      { title: "Testing mobile apps", description: "Unit, component and e2e tests.", kind: "PRACTICE", estimatedHours: 10, resourceKeys: ["roadmap-frontend"] },
      { title: "Ship to the stores", description: "Build, sign and release a real app.", kind: "PROJECT", estimatedHours: 12, resourceKeys: ["roadmap-frontend"] },
    ],
  },
  {
    title: "Proof & interview prep", description: "Portfolio and practice.", targetWeeks: 4,
    tasks: [
      { title: "Build a portfolio app", description: "A polished, published app with a public repo.", kind: "PROJECT", estimatedHours: 20, resourceKeys: ["react-learn", "roadmap-frontend"] },
      { title: "Algorithms & interview practice", description: "Timed problem solving.", kind: "ASSESSMENT", estimatedHours: 10, resourceKeys: ["leetcode"] },
    ],
  },
];

const GENERIC: TemplatePhase[] = [
  {
    title: "Discover your direction", description: "Compare real roles and their requirements.", targetWeeks: 1,
    tasks: [
      { title: "Research roles on O*NET", description: "Pick 2–3 target roles and note their required skills.", kind: "READ", estimatedHours: 4, resourceKeys: ["onet"] },
      { title: "Skim the role roadmaps", description: "Backend, frontend and DevOps maps to see the landscape.", kind: "READ", estimatedHours: 2, resourceKeys: ["roadmap-backend", "roadmap-frontend", "roadmap-devops"] },
    ],
  },
  {
    title: "Fundamentals", description: "Programming basics that transfer everywhere.", targetWeeks: 5,
    tasks: [
      { title: "Programming fundamentals", description: "Variables, control flow, functions, data structures, debugging.", kind: "LEARN", estimatedHours: 16, resourceKeys: ["freecodecamp", "cs50", "javascript-info"] },
      { title: "Web basics", description: "How the web works: HTTP, browsers, APIs.", kind: "LEARN", estimatedHours: 8, resourceKeys: ["mdn-learn"] },
      { title: "Git workflows", description: "Branching, PRs, clean history.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book"] },
    ],
  },
  {
    title: "Practice", description: "Data structures and algorithms.", targetWeeks: 5,
    tasks: [
      { title: "Data structures & algorithms", description: "Arrays, maps, trees, graphs, sorting, searching — timed practice.", kind: "ASSESSMENT", estimatedHours: 18, resourceKeys: ["leetcode"] },
      { title: "SQL basics", description: "Queries, joins, aggregations.", kind: "LEARN", estimatedHours: 8, resourceKeys: ["sqlbolt"] },
    ],
  },
  {
    title: "Proof & applications", description: "Ship a project and start applying.", targetWeeks: 4,
    tasks: [
      { title: "Build a small full-stack project", description: "Deployed, tested, documented, public repo.", kind: "PROJECT", estimatedHours: 20, resourceKeys: ["roadmap-backend", "freecodecamp"] },
      { title: "Prepare your application materials", description: "Resume, portfolio links, and a target job list on HireRank.", kind: "PRACTICE", estimatedHours: 6, resourceKeys: ["git-book", "roadmap-backend"] },
    ],
  },
];

export const ROLE_TEMPLATES: Record<RoleFamily, TemplatePhase[]> = {
  backend: BACKEND,
  frontend: FRONTEND,
  devops: DEVOPS,
  data: DATA,
  mobile: MOBILE,
  generic: GENERIC,
};
