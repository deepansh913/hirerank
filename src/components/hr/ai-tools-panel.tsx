"use client";

import * as React from "react";
import { Sparkles, MessagesSquare, Mail, Copy, Check, Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  generateInterviewQuestionsAction,
  draftCandidateEmailAction,
} from "@/actions/ai-tools";
import { EMAIL_PURPOSES, PURPOSE_LABEL } from "@/services/ai/tools";

export function AiToolsPanel({
  applicationId,
  candidateName,
}: {
  applicationId: string;
  candidateName: string;
}) {
  const [tab, setTab] = React.useState<"questions" | "email">("questions");
  const [purpose, setPurpose] = React.useState<string>("INTERVIEW_INVITE");
  const [output, setOutput] = React.useState<string | null>(null);
  const [provider, setProvider] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  async function run(kind: "questions" | "email") {
    setLoading(true);
    setOutput(null);
    setCopied(false);
    const res =
      kind === "questions"
        ? await generateInterviewQuestionsAction(applicationId)
        : await draftCandidateEmailAction(applicationId, purpose);
    setLoading(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setOutput(res.text);
    setProvider(res.provider);
    toast.success(kind === "questions" ? "Interview questions ready." : "Email draft ready.");
  }

  async function copy() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed.");
    }
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Wand2 className="size-4 text-primary" /> AI recruiter tools
          </h3>
          <p className="text-xs text-muted-foreground">
            Interview questions and candidate emails for {candidateName} — generated from the job requirements and this candidate&apos;s resume.
          </p>
        </div>
        <div className="flex rounded-md border border-border">
          <button
            type="button"
            onClick={() => { setTab("questions"); setOutput(null); }}
            className={`flex items-center gap-1.5 rounded-l-md px-3 py-1.5 text-xs font-medium ${tab === "questions" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
          >
            <MessagesSquare className="size-3.5" /> Questions
          </button>
          <button
            type="button"
            onClick={() => { setTab("email"); setOutput(null); }}
            className={`flex items-center gap-1.5 rounded-r-md px-3 py-1.5 text-xs font-medium ${tab === "email" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
          >
            <Mail className="size-3.5" /> Email
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {tab === "email" && (
          <div className="space-y-1.5">
            <Label className="text-xs">Email purpose</Label>
            <div className="flex flex-wrap gap-1.5">
              {EMAIL_PURPOSES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPurpose(p)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    purpose === p ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {PURPOSE_LABEL[p]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => void run(tab)} disabled={loading}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {tab === "questions" ? "Generate questions" : "Draft email"}
          </Button>
          {output && (
            <Button size="sm" variant="outline" onClick={copy}>
              {copied ? <Check className="size-4 text-sage" /> : <Copy className="size-4" />} Copy
            </Button>
          )}
          {output && provider && (
            <Badge variant={provider === "FALLBACK" ? "warning" : "success"}>
              {provider === "FALLBACK" ? "Rule-based (AI offline)" : `AI · ${provider}`}
            </Badge>
          )}
        </div>

        {output && (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-surface-1 p-3 text-xs leading-relaxed nice-scroll">
            {output}
          </pre>
        )}

        {!output && !loading && (
          <p className="text-xs text-muted-foreground">
            {tab === "questions"
              ? "Generates 8 targeted questions (behavioral, technical, situational) with what to look for in each answer."
              : "Drafts a warm, professional email you can edit and send yourself — HireRank never sends emails on your behalf."}
          </p>
        )}
      </div>
    </div>
  );
}