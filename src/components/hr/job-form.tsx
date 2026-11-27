"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/shared";
import { saveJob } from "@/actions/hr";
import { EMPLOYMENT_TYPES, WORKPLACE_TYPES, EXPERIENCE_LEVELS, JOB_STATUSES } from "@/lib/types";
import { statusLabel } from "@/components/shared";

export interface JobFormValues {
  title: string;
  department: string;
  description: string;
  responsibilities: string;
  requirements: string;
  benefits: string;
  aboutCompany: string;
  requiredSkills: string;
  preferredSkills: string;
  employmentType: string;
  workplaceType: string;
  experienceLevel: string;
  minExperienceYears: string;
  location: string;
  salaryMin: string;
  salaryMax: string;
  currency: string;
  salaryVisible: boolean;
  openings: string;
  deadline: string; // yyyy-mm-dd or ""
  status: string;
}

export function JobForm({ initial, jobId }: { initial: JobFormValues; jobId?: string }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await saveJob(fd, jobId);
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
      } else {
        toast.success(res.message ?? "Saved.");
        router.push("/hr/jobs");
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {error}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Basics</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="title">Job title *</Label>
            <Input id="title" name="title" defaultValue={initial.title} required placeholder="Senior Backend Engineer" />
            <FieldError message={fieldErrors.title} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="department">Department</Label>
            <Input id="department" name="department" defaultValue={initial.department} placeholder="Engineering" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input id="location" name="location" defaultValue={initial.location} placeholder="Bengaluru, India" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="employmentType">Employment type *</Label>
            <Select id="employmentType" name="employmentType" defaultValue={initial.employmentType}>
              {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{statusLabel(t)}</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="workplaceType">Workplace *</Label>
            <Select id="workplaceType" name="workplaceType" defaultValue={initial.workplaceType}>
              {WORKPLACE_TYPES.map((t) => <option key={t} value={t}>{statusLabel(t)}</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="experienceLevel">Experience level *</Label>
            <Select id="experienceLevel" name="experienceLevel" defaultValue={initial.experienceLevel}>
              {EXPERIENCE_LEVELS.map((t) => <option key={t} value={t}>{statusLabel(t)}</option>)}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="minExperienceYears">Min years of experience</Label>
            <Input id="minExperienceYears" name="minExperienceYears" type="number" min={0} max={40} defaultValue={initial.minExperienceYears} />
            <FieldError message={fieldErrors.minExperienceYears} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="openings">Openings</Label>
            <Input id="openings" name="openings" type="number" min={1} max={1000} defaultValue={initial.openings} />
            <FieldError message={fieldErrors.openings} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deadline">Application deadline</Label>
            <Input id="deadline" name="deadline" type="date" defaultValue={initial.deadline} />
            <FieldError message={fieldErrors.deadline} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <Select id="status" name="status" defaultValue={initial.status}>
              {JOB_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Description</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="description">Job description * (min 20 characters)</Label>
            <Textarea id="description" name="description" rows={5} defaultValue={initial.description} required />
            <FieldError message={fieldErrors.description} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="responsibilities">Responsibilities</Label>
            <Textarea id="responsibilities" name="responsibilities" rows={4} defaultValue={initial.responsibilities} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="requirements">Requirements</Label>
            <Textarea id="requirements" name="requirements" rows={4} defaultValue={initial.requirements} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="benefits">Benefits</Label>
            <Textarea id="benefits" name="benefits" rows={3} defaultValue={initial.benefits} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="aboutCompany">About the company (overrides company profile)</Label>
            <Textarea id="aboutCompany" name="aboutCompany" rows={3} defaultValue={initial.aboutCompany} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Skills</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="requiredSkills">Required skills (comma separated)</Label>
            <Input id="requiredSkills" name="requiredSkills" defaultValue={initial.requiredSkills} placeholder="TypeScript, Node.js, PostgreSQL" />
            <p className="text-xs text-muted-foreground">Weighted heavily in the match score (40/100).</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="preferredSkills">Preferred skills (comma separated)</Label>
            <Input id="preferredSkills" name="preferredSkills" defaultValue={initial.preferredSkills} placeholder="AWS, Docker, GraphQL" />
            <p className="text-xs text-muted-foreground">Nice-to-have skills (20/100).</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Compensation</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="currency">Currency</Label>
            <Input id="currency" name="currency" defaultValue={initial.currency} maxLength={3} placeholder="USD" />
            <FieldError message={fieldErrors.currency} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="salaryMin">Min salary</Label>
            <Input id="salaryMin" name="salaryMin" type="number" min={0} defaultValue={initial.salaryMin} placeholder="120000" />
            <FieldError message={fieldErrors.salaryMin} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="salaryMax">Max salary</Label>
            <Input id="salaryMax" name="salaryMax" type="number" min={0} defaultValue={initial.salaryMax} placeholder="180000" />
            <FieldError message={fieldErrors.salaryMax} />
          </div>
          <div className="flex items-end gap-2 pb-1">
            <input
              id="salaryVisible"
              name="salaryVisible"
              type="checkbox"
              className="h-4 w-4 rounded border-input"
              defaultChecked={initial.salaryVisible}
              value="true"
            />
            <Label htmlFor="salaryVisible" className="font-normal">Show salary to candidates</Label>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.push("/hr/jobs")}>Cancel</Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {pending ? "Saving…" : jobId ? "Save changes" : "Create job"}
        </Button>
      </div>
    </form>
  );
}
