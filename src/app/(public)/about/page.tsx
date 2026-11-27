import Link from "next/link";
import { PageHeader } from "@/components/shared";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeader title="About HireRank" description="An intelligent, explainable recruitment platform." />
      <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          HireRank is a local-first recruitment platform that connects candidates with HR
          professionals. Its core idea is simple: <strong className="text-foreground">every hiring signal should be explainable</strong>.
          When a recruiter sees a match score, they should be able to see exactly why the score
          was given — which skills matched, which are missing, and which parts of the resume
          provide the evidence.
        </p>
        <p>
          The ranking engine is deterministic and rule-based by default, so it works reliably
          without any external AI service. An optional local Ollama model can refine semantic
          relevance, but the application falls back to the rule-based engine automatically when
          no model is available.
        </p>
        <p>
          HireRank is designed with fairness in mind: scores are computed only from skills,
          experience, role-relevant keywords and project evidence. Personal characteristics are
          never used. Scores are decision-support indicators — a human recruiter always reviews
          candidates before making employment decisions.
        </p>
        <p>
          <Link href="/" className="font-medium text-foreground underline">Back to home</Link>
        </p>
      </div>
    </div>
  );
}
