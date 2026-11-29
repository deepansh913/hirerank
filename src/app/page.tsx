import Link from "next/link";
import {
  ArrowRight, ShieldCheck, FileText, BrainCircuit, BarChart3, Users, Lock, Scale,
  Map, Sparkles, Target, GraduationCap, Briefcase, Server, MessageSquareText, CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/landing/reveal";
import { LiveDemo } from "@/components/landing/live-demo";
import { DEFAULT_WEIGHTS } from "@/lib/types";

const NAV_LINKS = [
  { href: "#demo", label: "Live demo" },
  { href: "#features", label: "Features" },
  { href: "#roadmaps", label: "Roadmaps" },
  { href: "#copilot", label: "Career Copilot" },
  { href: "#methodology", label: "Methodology" },
  { href: "#faq", label: "FAQ" },
];

const FEATURES = [
  { icon: Target, title: "Explainable match scores", body: "Every application gets a 0–100 score with a per-criterion breakdown, matched/missing skills and verbatim resume evidence — never a black box." },
  { icon: Map, title: "Personalized career roadmaps", body: "Job-specific roadmaps with skill-gap statuses, phases, rich tasks and verified learning links. Regenerate without losing completed progress." },
  { icon: Sparkles, title: "Career Copilot", body: "Six specialist AI modes — mentor, resume, interview, tutor, job match, roadmap — grounded in your own data, with honest offline fallback." },
  { icon: BarChart3, title: "Recruiter analytics", body: "Pipeline, funnel and score analytics with CSV exports. Company-scoped data, so recruiters only ever see their own candidates." },
  { icon: MessageSquareText, title: "Status you can trust", body: "Automatic status updates and notifications at every pipeline step — no ghosting, no guessing." },
  { icon: FileText, title: "Resume pipeline", body: "PDF/DOCX upload with magic-byte validation, text extraction and structured parsing — stored server-side, never exposed publicly." },
];

const STEPS = [
  { n: "1", title: "Upload your resume", body: "PDF or DOCX. We extract the text and parse skills, experience and projects. Unknown fields are marked unknown — never guessed." },
  { n: "2", title: "Get scored, honestly", body: "Each application is scored against the actual job description with evidence snippets. You see exactly why." },
  { n: "3", title: "Prepare and progress", body: "Turn your skill gaps into a roadmap, track tasks, and practice with the Career Copilot — all in one workspace." },
];

const FAQS = [
  { q: "Does an AI decide who gets hired?", a: "No. Scores are decision-support indicators for recruiters. Every pipeline decision is made by a human, and every score comes with its evidence." },
  { q: "What does the Career Copilot use to answer?", a: "Only your own data — your profile, resumes, applications, saved jobs and roadmaps — plus an optional local Ollama model. When no model is configured, it says so and gives rule-based guidance instead." },
  { q: "Can I apply without finishing a roadmap?", a: "Always. “Prepare for this job” is optional preparation. Applying is never gated on a score, a roadmap or anything else." },
  { q: "Where does my data live?", a: "On the server you run HireRank on. There is no third-party analytics, no tracking pixels and no external AI API by default." },
  { q: "Is the scoring fair?", a: "The engine only reads skills, experience, role-relevant keywords and project evidence. It never scores on name, age, gender, nationality, photo or any personal characteristic." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* 1 · Nav */}
      <header className="glass sticky top-0 z-40 border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 lg:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Users className="size-4" />
            </span>
            <span className="text-lg font-semibold tracking-tight">HireRank</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="nav-underline hover:text-foreground">{l.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link href="/auth/candidate/login">Candidate sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/auth/hr/login">Recruiter sign in</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* 2 · Hero */}
      <section id="hero" className="relative overflow-hidden border-b border-border">
        <div className="mesh-bg" aria-hidden="true" />
        <div className="absolute inset-0 grid-lines" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 text-center lg:px-6 lg:py-28">
          <Reveal className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground badge-shine">
            <BrainCircuit className="size-3.5" />
            Explainable matching · local-first · human-in-the-loop
          </Reveal>
          <Reveal delay={60}>
            <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Hire smarter with resumes that{" "}
              <span className="font-display italic text-gradient">explain themselves</span>
            </h1>
          </Reveal>
          <Reveal delay={120}>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg text-muted-foreground">
              HireRank pairs candidates with recruiters through transparent, evidence-based matching — plus
              personalized career roadmaps and a local AI copilot that never pretends to be something it is not.
            </p>
          </Reveal>
          <Reveal delay={180} className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild className="glow-copper">
              <Link href="/auth/candidate/register">Start as candidate <ArrowRight className="size-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="glass hover:border-primary/60">
              <Link href="/auth/hr/register">Hire with HireRank</Link>
            </Button>
          </Reveal>
          <Reveal delay={240} className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="gap-1"><ShieldCheck className="size-3" /> No third-party trackers</Badge>
            <Badge variant="secondary" className="gap-1"><Scale className="size-3" /> Fairness by design</Badge>
            <Badge variant="secondary" className="gap-1"><Lock className="size-3" /> Your data stays on your server</Badge>
          </Reveal>
        </div>
      </section>

      {/* 3 · Live demo */}
      <section id="demo" className="border-b border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Live demo</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Try the <span className="font-display italic">real</span> scoring engine — right here
            </h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Edit the resume and job below and compute a match score. This is the same production engine
              (<code>rankResume</code>, rule-based-v1) the platform uses — running entirely in your browser.
            </p>
          </Reveal>
          <Reveal delay={80} className="mt-8">
            <LiveDemo />
          </Reveal>
        </div>
      </section>

      {/* 4 · How it works */}
      <section id="how-it-works" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">How HireRank works</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">Three steps, no black boxes.</p>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 80}>
                <div className="hover-lift h-full rounded-lg border border-border bg-card p-5">
                  <span className="flex size-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">{s.n}</span>
                  <h3 className="mt-3 font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · Features grid */}
      <section id="features" className="border-b border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">One platform, both sides of the table</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Candidates get clarity and preparation; recruiters get evidence and a clean pipeline.
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 60}>
                <div className="hover-lift h-full rounded-lg border border-border bg-card p-5">
                  <f.icon className="size-5 text-primary" />
                  <h3 className="mt-3 font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6 · Roadmaps deep-dive */}
      <section id="roadmaps" className="border-b border-border">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 lg:grid-cols-2 lg:items-center lg:px-6 lg:py-20">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Feature 1</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Career roadmaps built from <span className="font-display italic">your gaps</span>
            </h2>
            <p className="mt-3 text-muted-foreground">
              Pick a role — or open any job and choose “Prepare for this job”. HireRank analyses the skills
              the role requires against your profile and resume, then generates a phased plan.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                "Skill-gap statuses: demonstrated, partial, needs improvement, not evidenced, optional",
                "Phases with rich tasks — learn, practice, project, assessment, reading",
                "Every resource link verified live before it is shipped",
                "Progress tracking; versioned regeneration keeps completed work",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sage" /> {t}
                </li>
              ))}
            </ul>
            <Button className="mt-6" asChild>
              <Link href="/candidate/roadmaps">Open roadmaps <ArrowRight className="size-4" /></Link>
            </Button>
          </Reveal>
          <Reveal delay={80}>
            <div className="rounded-lg border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Example · Senior Backend Engineer</p>
              <div className="mt-3 space-y-2">
                {[
                  { k: "Close your skill gaps first", v: "gap-focus", c: "border-copper bg-copper/10 text-copper" },
                  { k: "Foundations", v: "3 tasks", c: "border-slate/50 bg-surface-1 text-slate" },
                  { k: "Backend core", v: "3 tasks", c: "border-slate/50 bg-surface-1 text-slate" },
                  { k: "Production skills", v: "3 tasks", c: "border-slate/50 bg-surface-1 text-slate" },
                  { k: "Proof & interview prep", v: "4 tasks", c: "border-sage/60 bg-sage/10 text-sage" },
                ].map((p) => (
                  <div key={p.k} className={`rounded-md border p-2.5 text-xs font-medium ${p.c}`}>
                    {p.k} <span className="float-right opacity-70">{p.v}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Illustration of the roadmap board: colored task nodes, click to select, status cycles TODO → in progress → done → skipped.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7 · Copilot deep-dive */}
      <section id="copilot" className="border-b border-border bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 lg:grid-cols-2 lg:items-center lg:px-6 lg:py-20">
          <Reveal delay={80} className="order-2 lg:order-1">
            <div className="rounded-lg border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Six modes</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["Career Mentor", "Resume Expert", "Interview Coach", "Learning Tutor", "Job Match Advisor", "Roadmap Guide"].map((m) => (
                  <Badge key={m} variant="secondary">{m}</Badge>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex gap-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><Users className="size-3" /></span>
                  <p className="max-w-[85%] rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs">Which of my applications looks strongest and why?</p>
                </div>
                <div className="flex gap-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary"><Sparkles className="size-3" /></span>
                  <p className="max-w-[85%] rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground">
                    Your Senior Backend Engineer application scores highest — 4 of 5 required skills are evidenced with action verbs…
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">
                Streaming replies with stop, regenerate and copy. When no local model is configured the copilot says so and gives rule-based guidance — it never fakes an AI reply.
              </p>
            </div>
          </Reveal>
          <Reveal className="order-1 lg:order-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Feature 2</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              The <span className="font-display italic">Career Copilot</span> that knows your context
            </h2>
            <p className="mt-3 text-muted-foreground">
              A career assistant with six specialist modes, grounded in your own profile, applications and
              roadmaps — never anyone else&apos;s data. Runs on a local model when available, and is honest when it is not.
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                "Context scoped to your own rows — cross-user access is impossible by construction",
                "Rate limits per IP, per user and per day",
                "Conversation history with auto-titles, delete and regenerate",
                "Prompt-injection defence: your text is always treated as data",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sage" /> {t}
                </li>
              ))}
            </ul>
            <Button className="mt-6" asChild>
              <Link href="/candidate/assistant">Open Career Copilot <ArrowRight className="size-4" /></Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* 8 · For candidates */}
      <section id="candidates" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">For candidates</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">Everything you need to understand where you stand and what to do next.</p>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: FileText, t: "Resumes", d: "Upload, parse and manage. Your files stay server-side." },
              { icon: Briefcase, t: "Jobs", d: "Browse published roles with live match scores and readiness." },
              { icon: Map, t: "Roadmaps", d: "Turn gaps into phased, trackable plans." },
              { icon: GraduationCap, t: "Portfolio", d: "Showcase projects with repo links — verified only when actually fetched." },
            ].map((c, i) => (
              <Reveal key={c.t} delay={i * 60}>
                <div className="hover-lift h-full rounded-lg border border-border bg-card p-5">
                  <c.icon className="size-5 text-primary" />
                  <h3 className="mt-3 font-semibold">{c.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 9 · For recruiters */}
      <section id="recruiters" className="border-b border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">For recruiters</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Evidence, not vibes. Every score ships with its breakdown and the resume snippet it came from.
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { t: "Company-scoped", d: "You only ever see your own company's jobs, candidates and analytics. Cross-company access returns 404." },
              { t: "Explainable pipeline", d: "Stage transitions are explicit and audited. Compare candidates side by side with score breakdowns." },
              { t: "Exports", d: "CSV exports for applicants and analytics, with formula-injection-safe cells." },
            ].map((c, i) => (
              <Reveal key={c.t} delay={i * 60}>
                <div className="hover-lift h-full rounded-lg border border-border bg-card p-5">
                  <h3 className="font-semibold">{c.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10 · Methodology */}
      <section id="methodology" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">The methodology, in the open</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              The score is a weighted sum of five criteria. Weights are configurable, versioned
              (<code>rule-based-v1</code>) and shown with every score.
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-5">
            {Object.entries(DEFAULT_WEIGHTS).map(([k, v], i) => (
              <Reveal key={k} delay={i * 50}>
                <div className="rounded-lg border border-border bg-card p-4 text-center">
                  <p className="text-2xl font-bold tabular-nums text-primary">{v}</p>
                  <p className="mt-1 text-xs capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1").trim()}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={120} className="mt-6 rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Fairness rules</p>
            <p className="mt-1">
              The engine reads skills, experience, role-relevant keywords and project evidence only. It never scores on
              name, age, gender, nationality, photo or personal background. Scores are overlap estimates — decision
              support for humans, never automated rejection.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 11 · Security */}
      <section id="security" className="border-b border-border bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Security & privacy</h2>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Lock, t: "Hardened by default", d: "HttpOnly JWT session cookies, security headers, rate limiting on auth and uploads." },
              { icon: ShieldCheck, t: "Validated uploads", d: "Magic-byte file checks, size caps, random storage names, role-and-ownership download checks." },
              { icon: Scale, t: "Scoped data", d: "Every query is scoped to the signed-in user or company. Cross-user access returns 404." },
              { icon: Server, t: "Local-first AI", d: "Optional local Ollama model. No external AI API is required or contacted by default." },
            ].map((s, i) => (
              <Reveal key={s.t} delay={i * 60}>
                <div className="hover-lift h-full rounded-lg border border-border bg-card p-5">
                  <s.icon className="size-5 text-primary" />
                  <h3 className="mt-3 font-semibold">{s.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 12 · Platform */}
      <section id="platform" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Built to run anywhere</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Next.js, React, TypeScript, Tailwind and Prisma. SQLite locally, PostgreSQL in production —
              the schema ships both variants and migrations are additive.
            </p>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { t: "Deterministic core", d: "Scoring, parsing and roadmap generation are pure functions — testable and reproducible." },
              { t: "Optional AI", d: "Enable Ollama for the copilot and ranking blend, or run fully rule-based." },
              { t: "Deploy in minutes", d: "One build command, one database, health-check endpoint included." },
            ].map((c, i) => (
              <Reveal key={c.t} delay={i * 60}>
                <div className="hover-lift h-full rounded-lg border border-border bg-card p-5">
                  <h3 className="font-semibold">{c.t}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 13 · FAQ + CTA */}
      <section id="faq" className="border-b border-border bg-card/40">
        <div className="mx-auto max-w-3xl px-4 py-16 lg:px-6 lg:py-20">
          <Reveal>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Questions, answered</h2>
          </Reveal>
          <div className="mt-8 space-y-3">
            {FAQS.map((f, i) => (
              <Reveal key={f.q} delay={i * 40}>
                <details className="group rounded-lg border border-border bg-card p-4">
                  <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">
                    <span className="flex items-center justify-between">
                      {f.q}
                      <span className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="cta" className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center lg:px-6">
          <Reveal>
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Ready to hire — and be hired — <span className="font-display italic text-primary">honestly?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Create a candidate account or a recruiter account in seconds. Demo accounts are seeded in the README.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild>
                <Link href="/auth/candidate/register">Get started free <ArrowRight className="size-4" /></Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/about">Read the docs</Link>
            </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:flex-row lg:px-6">
          <p>HireRank — explainable resume matching. Scores are decision support; a human always makes the hiring decision.</p>
          <div className="flex gap-4">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
