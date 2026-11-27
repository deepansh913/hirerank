import Link from "next/link";
import {
  ArrowRight, ShieldCheck, FileText, BrainCircuit, BarChart3, Users, Lock, Scale,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 lg:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Users className="size-4" />
            </span>
            <span className="text-lg font-semibold tracking-tight">HireRank</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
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

      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center lg:px-6 lg:py-28">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <BrainCircuit className="size-3.5" />
            Explainable AI resume ranking — local-first, human-in-the-loop
          </div>
          <h1 className="mx-auto max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Hire smarter with resumes that explain themselves
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg text-muted-foreground">
            HireRank helps candidates find the right roles and helps recruiters evaluate every
            application with a transparent, evidence-based match score — never a black box.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link href="/auth/candidate/register">
                I&apos;m a candidate <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/auth/hr/register">
                I&apos;m hiring <ArrowRight />
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Free for local development · No cloud AI required · Your data stays on your machine
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16 lg:px-6 lg:py-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: BrainCircuit,
              title: "Explainable match scores",
              text: "Every score comes with a criterion-by-criterion breakdown, matched and missing skills, and verbatim evidence snippets from the resume.",
            },
            {
              icon: FileText,
              title: "Resume parsing pipeline",
              text: "Upload PDF or DOCX resumes. HireRank extracts text, skills, experience, education, projects and certifications — and lets candidates correct the result.",
            },
            {
              icon: Scale,
              title: "Fair by design",
              text: "Scoring uses only skills, experience and role relevance. It never considers name, photo, age, gender or background. A human always makes the final call.",
            },
            {
              icon: BarChart3,
              title: "Recruitment analytics",
              text: "Funnel metrics, application trends, per-job volume and CSV exports — all computed from real data, never fabricated.",
            },
            {
              icon: Lock,
              title: "Private & secure",
              text: "HTTP-only signed sessions, bcrypt password hashing, server-side authorization on every operation, and resumes stored outside the web root.",
            },
            {
              icon: ShieldCheck,
              title: "Works without an LLM",
              text: "A deterministic rule-based engine powers scoring out of the box. Optionally connect a local Ollama model for semantic refinement — with automatic fallback.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-lg border border-border bg-card p-5 shadow-sm">
              <f.icon className="size-5 text-muted-foreground" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:px-6">
          <h2 className="text-center text-2xl font-semibold tracking-tight">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              ["1", "Candidates apply", "Candidates build a profile, upload a resume, and apply to published jobs with one click. Every application is scored automatically."],
              ["2", "Resumes are ranked", "The engine compares the resume against the job's required and preferred skills, experience and role keywords — and shows its work."],
              ["3", "Recruiters decide", "Recruiters see scores, evidence and missing skills, shortlist, interview and hire. The score informs — it never decides."],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {n}
                </span>
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Button size="lg" asChild>
              <Link href="/auth/candidate/register">Get started as a candidate <ArrowRight /></Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground lg:px-6">
          <span>© {new Date().getFullYear()} HireRank. Local-first recruitment platform.</span>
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
