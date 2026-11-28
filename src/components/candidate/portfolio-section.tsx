"use client";

import * as React from "react";
import { FolderGit2, Github, Star, Trash2, Plus, Loader2, BadgeCheck, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { addProjectAction, deleteProjectAction, verifyProjectAction } from "@/actions/portfolio";

type Project = {
  id: string;
  title: string;
  description: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  techStack: unknown;
  verified: boolean;
  stars: number | null;
};

export function PortfolioSection({ projects }: { projects: Project[] }) {
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [repoUrl, setRepoUrl] = React.useState("");
  const [demoUrl, setDemoUrl] = React.useState("");
  const [techStack, setTechStack] = React.useState("");

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    setPending("add");
    const res = await addProjectAction({
      title,
      description: description || undefined,
      repoUrl: repoUrl || undefined,
      demoUrl: demoUrl || undefined,
      techStack: techStack.split(",").map((s) => s.trim()).filter(Boolean),
    });
    setPending(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Project added to your portfolio.");
    setOpen(false);
    setTitle("");
    setDescription("");
    setRepoUrl("");
    setDemoUrl("");
    setTechStack("");
  }

  async function onVerify(id: string) {
    setPending(id);
    const res = await verifyProjectAction(id);
    setPending(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Repository verified — we fetched its metadata from GitHub.");
  }

  async function onDelete(id: string) {
    setPending(id);
    const res = await deleteProjectAction(id);
    setPending(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Project removed.");
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border p-4">
        <div>
          <h2 className="font-semibold">Portfolio projects</h2>
          <p className="text-xs text-muted-foreground">
            Showcase what you have built. GitHub links are marked verified only after we actually fetch the repository.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setOpen((o) => !o)}>
          <Plus className="size-4" /> Add project
        </Button>
      </div>

      {open && (
        <form onSubmit={onAdd} className="space-y-3 border-b border-border p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-title">Title</Label>
              <Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-tech">Tech stack (comma separated)</Label>
              <Input id="p-tech" value={techStack} onChange={(e) => setTechStack(e.target.value)} placeholder="TypeScript, PostgreSQL, Docker" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-16" maxLength={1000} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-repo">GitHub repo URL</Label>
              <Input id="p-repo" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/you/project" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-demo">Demo URL (optional)</Label>
              <Input id="p-demo" value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={pending === "add" || title.trim().length < 2}>
              {pending === "add" ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Add
            </Button>
          </div>
        </form>
      )}

      <div className="divide-y divide-border">
        {projects.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">No projects yet. Add one — even a small, finished project beats a big, unfinished one.</p>
        )}
        {projects.map((p) => {
          const tech = Array.isArray(p.techStack) ? (p.techStack as string[]) : [];
          return (
            <div key={p.id} className="flex items-start gap-3 p-4">
              <FolderGit2 className="mt-0.5 size-5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{p.title}</p>
                  {p.verified ? (
                    <Badge variant="success" className="gap-1"><BadgeCheck className="size-3" /> Verified{p.stars != null ? ` · ★ ${p.stars}` : ""}</Badge>
                  ) : (
                    <Badge variant="secondary">Unverified</Badge>
                  )}
                </div>
                {p.description && <p className="mt-0.5 text-sm text-muted-foreground">{p.description}</p>}
                {tech.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {tech.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
                  </div>
                )}
                <div className="mt-1 flex flex-wrap gap-3 text-xs">
                  {p.repoUrl && (
                    <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                      <Github className="size-3.5" /> Repository <ExternalLink className="size-3" />
                    </a>
                  )}
                  {p.demoUrl && (
                    <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                      Live demo <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                {p.repoUrl && !p.verified && (
                  <Button size="sm" variant="outline" onClick={() => void onVerify(p.id)} disabled={pending === p.id}>
                    {pending === p.id ? <Loader2 className="size-3.5 animate-spin" /> : <Star className="size-3.5" />} Verify
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => void onDelete(p.id)} disabled={pending === p.id} aria-label="Delete project">
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}