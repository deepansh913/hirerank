"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Save, Printer, Copy, Check, Plus, Trash2, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ResumePreview } from "@/components/candidate/resume-preview";
import { updateResumeAction } from "@/actions/resume-builder";
import { resumeToText } from "@/services/resume-builder/service";
import { RESUME_TEMPLATES, type ResumeContent, type ResumeTemplate } from "@/lib/types";

const TEMPLATE_LABEL: Record<ResumeTemplate, string> = {
  CLASSIC: "Classic",
  MODERN: "Modern",
  COMPACT: "Compact",
};

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function ResumeBuilderEditor({
  resumeId,
  initialTitle,
  initialTemplate,
  initialContent,
}: {
  resumeId: string;
  initialTitle: string;
  initialTemplate: string;
  initialContent: ResumeContent;
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState(initialTitle);
  const [template, setTemplate] = React.useState<ResumeTemplate>(
    RESUME_TEMPLATES.includes(initialTemplate as ResumeTemplate) ? (initialTemplate as ResumeTemplate) : "CLASSIC",
  );
  const [content, setContent] = React.useState<ResumeContent>(initialContent);
  const [saving, setSaving] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);

  function patch(p: Partial<ResumeContent>) {
    setContent((c) => ({ ...c, ...p }));
    setDirty(true);
  }

  async function save() {
    setSaving(true);
    const res = await updateResumeAction(resumeId, { title, template, content });
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setDirty(false);
    toast.success("Resume saved.");
    router.refresh();
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(resumeToText(content));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed.");
    }
  }

  return (
    <div className="-m-4 lg:-m-6">
      {/* Toolbar */}
      <div className="sticky top-14 z-30 flex flex-wrap items-center gap-2 border-b border-border bg-background/90 px-4 py-2 backdrop-blur">
        <Button variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/candidate/resume-builder"><ArrowLeft className="size-4" /> All resumes</Link>
        </Button>
        <Input
          value={title}
          onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
          className="h-8 w-48 text-sm"
          aria-label="Resume title"
        />
        <div className="flex rounded-md border border-border">
          {RESUME_TEMPLATES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => { setTemplate(t); setDirty(true); }}
              className={`px-2.5 py-1 text-xs font-medium first:rounded-l-md last:rounded-r-md ${
                template === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
              }`}
            >
              {TEMPLATE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {dirty && <Badge variant="warning">Unsaved</Badge>}
          <Button size="sm" variant="outline" onClick={copyText}>
            {copied ? <Check className="size-4 text-sage" /> : <Copy className="size-4" />} Copy text
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" /> Print / PDF
          </Button>
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
          </Button>
        </div>
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-2 lg:p-6">
        {/* Editor */}
        <div className="space-y-4">
          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">Contact</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" value={content.fullName} onChange={(v) => patch({ fullName: v })} placeholder="Alice Johnson" />
              <Field label="Email" value={content.email} onChange={(v) => patch({ email: v })} />
              <Field label="Phone" value={content.phone} onChange={(v) => patch({ phone: v })} />
              <Field label="Location" value={content.location} onChange={(v) => patch({ location: v })} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Links</Label>
                <Button size="sm" variant="ghost" onClick={() => patch({ links: [...content.links, { label: "", url: "" }] })}>
                  <Plus className="size-3.5" /> Add link
                </Button>
              </div>
              {content.links.map((l, i) => (
                <div key={i} className="flex gap-2">
                  <Input className="w-32" placeholder="Label" value={l.label} onChange={(e) => { const links = [...content.links]; links[i] = { ...l, label: e.target.value }; patch({ links }); }} />
                  <Input placeholder="https://…" value={l.url} onChange={(e) => { const links = [...content.links]; links[i] = { ...l, url: e.target.value }; patch({ links }); }} />
                  <Button size="icon" variant="ghost" aria-label="Remove link" onClick={() => patch({ links: content.links.filter((_, j) => j !== i) })}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2 rounded-lg border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">Summary</h2>
            <Textarea value={content.summary} onChange={(e) => patch({ summary: e.target.value })} className="min-h-20" placeholder="2–3 lines about what you do and what you're looking for." maxLength={2000} />
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Experience</h2>
              <Button size="sm" variant="ghost" onClick={() => patch({ experience: [...content.experience, { role: "", company: "", location: "", start: "", end: "", bullets: [] }] })}>
                <Plus className="size-3.5" /> Add role
              </Button>
            </div>
            {content.experience.map((e, i) => (
              <div key={i} className="space-y-2 rounded-md border border-border p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Role" value={e.role} onChange={(v) => { const x = [...content.experience]; x[i] = { ...e, role: v }; patch({ experience: x }); }} />
                  <Field label="Company" value={e.company} onChange={(v) => { const x = [...content.experience]; x[i] = { ...e, company: v }; patch({ experience: x }); }} />
                  <Field label="Location" value={e.location} onChange={(v) => { const x = [...content.experience]; x[i] = { ...e, location: v }; patch({ experience: x }); }} />
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Start" value={e.start} onChange={(v) => { const x = [...content.experience]; x[i] = { ...e, start: v }; patch({ experience: x }); }} placeholder="2021" />
                    <Field label="End" value={e.end} onChange={(v) => { const x = [...content.experience]; x[i] = { ...e, end: v }; patch({ experience: x }); }} placeholder="Present" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Bullets (one per line — start with an action verb, add a number)</Label>
                  <Textarea
                    className="min-h-20 font-mono text-xs"
                    value={e.bullets.join("\n")}
                    onChange={(ev) => { const x = [...content.experience]; x[i] = { ...e, bullets: ev.target.value.split("\n") }; patch({ experience: x }); }}
                    placeholder={"Built and scaled REST APIs serving 2M requests/day\nReduced p95 latency by 40%"}
                  />
                </div>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => patch({ experience: content.experience.filter((_, j) => j !== i) })}>
                  <Trash2 className="size-3.5" /> Remove role
                </Button>
              </div>
            ))}
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Projects</h2>
              <Button size="sm" variant="ghost" onClick={() => patch({ projects: [...content.projects, { name: "", description: "", tech: "", url: "" }] })}>
                <Plus className="size-3.5" /> Add project
              </Button>
            </div>
            {content.projects.map((p, i) => (
              <div key={i} className="space-y-2 rounded-md border border-border p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Name" value={p.name} onChange={(v) => { const x = [...content.projects]; x[i] = { ...p, name: v }; patch({ projects: x }); }} />
                  <Field label="Tech" value={p.tech} onChange={(v) => { const x = [...content.projects]; x[i] = { ...p, tech: v }; patch({ projects: x }); }} placeholder="TypeScript, PostgreSQL" />
                </div>
                <Field label="Description" value={p.description} onChange={(v) => { const x = [...content.projects]; x[i] = { ...p, description: v }; patch({ projects: x }); }} />
                <Field label="URL" value={p.url} onChange={(v) => { const x = [...content.projects]; x[i] = { ...p, url: v }; patch({ projects: x }); }} />
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => patch({ projects: content.projects.filter((_, j) => j !== i) })}>
                  <Trash2 className="size-3.5" /> Remove project
                </Button>
              </div>
            ))}
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Education</h2>
              <Button size="sm" variant="ghost" onClick={() => patch({ education: [...content.education, { degree: "", institution: "", start: "", end: "", detail: "" }] })}>
                <Plus className="size-3.5" /> Add education
              </Button>
            </div>
            {content.education.map((ed, i) => (
              <div key={i} className="space-y-2 rounded-md border border-border p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Degree" value={ed.degree} onChange={(v) => { const x = [...content.education]; x[i] = { ...ed, degree: v }; patch({ education: x }); }} />
                  <Field label="Institution" value={ed.institution} onChange={(v) => { const x = [...content.education]; x[i] = { ...ed, institution: v }; patch({ education: x }); }} />
                  <Field label="Start" value={ed.start} onChange={(v) => { const x = [...content.education]; x[i] = { ...ed, start: v }; patch({ education: x }); }} />
                  <Field label="End" value={ed.end} onChange={(v) => { const x = [...content.education]; x[i] = { ...ed, end: v }; patch({ education: x }); }} />
                </div>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => patch({ education: content.education.filter((_, j) => j !== i) })}>
                  <Trash2 className="size-3.5" /> Remove
                </Button>
              </div>
            ))}
          </section>

          <section className="space-y-2 rounded-lg border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">Skills</h2>
            <Textarea
              className="min-h-16"
              value={content.skills.join(", ")}
              onChange={(e) => patch({ skills: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
              placeholder="TypeScript, Node.js, PostgreSQL, Docker"
            />
            <p className="text-xs text-muted-foreground">Comma separated. Only list skills you can evidence in an interview.</p>
          </section>

          <section className="space-y-3 rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Certifications</h2>
              <Button size="sm" variant="ghost" onClick={() => patch({ certifications: [...content.certifications, { name: "", issuer: "", year: "" }] })}>
                <Plus className="size-3.5" /> Add
              </Button>
            </div>
            {content.certifications.map((c, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[2fr_2fr_1fr_auto]">
                <Field label="Name" value={c.name} onChange={(v) => { const x = [...content.certifications]; x[i] = { ...c, name: v }; patch({ certifications: x }); }} />
                <Field label="Issuer" value={c.issuer} onChange={(v) => { const x = [...content.certifications]; x[i] = { ...c, issuer: v }; patch({ certifications: x }); }} />
                <Field label="Year" value={c.year} onChange={(v) => { const x = [...content.certifications]; x[i] = { ...c, year: v }; patch({ certifications: x }); }} />
                <Button size="icon" variant="ghost" className="mt-6 text-destructive" aria-label="Remove certification" onClick={() => patch({ certifications: content.certifications.filter((_, j) => j !== i) })}>
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </section>
        </div>

        {/* Live preview */}
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Live preview · {TEMPLATE_LABEL[template]} template
          </p>
          <div className="overflow-hidden rounded-lg border border-border">
            <ResumePreview content={content} template={template} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            “Print / PDF” opens your browser&apos;s print dialog — choose <em>Save as PDF</em>. Only the resume page is printed.
          </p>
        </div>
      </div>
    </div>
  );
}