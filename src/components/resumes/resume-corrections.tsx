"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { correctParsedResume } from "@/actions/candidate";
import type { ParsedResume } from "@/lib/types";

export function ResumeCorrections({
  resumeId,
  parsed,
}: {
  resumeId: string;
  parsed: ParsedResume;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await correctParsedResume(resumeId, fd);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "Updated.");
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" defaultValue={parsed.name ?? ""} placeholder={parsed.name ?? "Unknown"} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" defaultValue={parsed.email ?? ""} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" defaultValue={parsed.phone ?? ""} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="location">Location</Label>
        <Input id="location" name="location" defaultValue={parsed.location ?? ""} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="yearsOfExperience">Years of experience</Label>
        <Input
          id="yearsOfExperience"
          name="yearsOfExperience"
          type="number"
          min={0}
          max={60}
          defaultValue={parsed.yearsOfExperience ?? ""}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="skills">Skills (comma separated)</Label>
        <Input id="skills" name="skills" defaultValue={parsed.skills.join(", ")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="certifications">Certifications</Label>
        <Input id="certifications" name="certifications" defaultValue={parsed.certifications.join(", ")} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="languages">Languages</Label>
        <Input id="languages" name="languages" defaultValue={parsed.languages.join(", ")} />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="summary">Summary</Label>
        <Textarea id="summary" name="summary" rows={3} defaultValue={parsed.summary ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
          Save corrections
        </Button>
      </div>
    </form>
  );
}
