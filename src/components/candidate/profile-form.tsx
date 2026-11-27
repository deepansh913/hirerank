"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/shared";
import { saveProfile } from "@/actions/candidate";
import type {
  ProfileCertification,
  ProfileEducation,
  ProfileExperience,
  ProfileLanguage,
  ProfileProject,
} from "@/lib/types";

const uid = () => Math.random().toString(36).slice(2, 10);

interface ProfileFormProps {
  initial: {
    name: string;
    phone: string;
    location: string;
    headline: string;
    summary: string;
    linkedinUrl: string;
    githubUrl: string;
    portfolioUrl: string;
    skills: string;
    preferredJobTitles: string;
    preferredLocations: string;
    preferredEmploymentTypes: string;
    expectedSalaryMin: string;
    expectedSalaryMax: string;
    experience: ProfileExperience[];
    education: ProfileEducation[];
    projects: ProfileProject[];
    certifications: ProfileCertification[];
    languages: ProfileLanguage[];
    achievements: string;
  };
}

export function ProfileForm({ initial }: ProfileFormProps) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const [experience, setExperience] = React.useState<ProfileExperience[]>(initial.experience);
  const [education, setEducation] = React.useState<ProfileEducation[]>(initial.education);
  const [projects, setProjects] = React.useState<ProfileProject[]>(initial.projects);
  const [certifications, setCertifications] = React.useState<ProfileCertification[]>(initial.certifications);
  const [languages, setLanguages] = React.useState<ProfileLanguage[]>(initial.languages);

  const formRef = React.useRef<HTMLFormElement>(null);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await saveProfile(formData);
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
      } else {
        toast.success(res.message ?? "Profile saved.");
        router.refresh();
      }
    });
  };

  const upd = <T extends { id: string },>(
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    id: string,
    key: string,
    value: string,
  ) => setter((arr) => arr.map((x) => (x.id === id ? { ...x, [key]: value } : x)) as T[]);

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-6">
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {error}
        </div>
      )}

      {/* Hidden JSON fields for list sections */}
      <input type="hidden" name="experience" value={JSON.stringify(experience)} readOnly />
      <input type="hidden" name="education" value={JSON.stringify(education)} readOnly />
      <input type="hidden" name="projects" value={JSON.stringify(projects)} readOnly />
      <input type="hidden" name="certifications" value={JSON.stringify(certifications)} readOnly />
      <input type="hidden" name="languages" value={JSON.stringify(languages)} readOnly />

      {/* Personal */}
      <Card>
        <CardHeader><CardTitle className="text-base">Personal information</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name *</Label>
            <Input id="name" name="name" defaultValue={initial.name} required />
            <FieldError message={fieldErrors.name} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" defaultValue={initial.phone} placeholder="+1 555 000 1234" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input id="location" name="location" defaultValue={initial.location} placeholder="Bengaluru, India" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="headline">Professional headline</Label>
            <Input id="headline" name="headline" defaultValue={initial.headline} placeholder="Senior Backend Engineer" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="summary">Profile summary</Label>
            <Textarea id="summary" name="summary" defaultValue={initial.summary} rows={4} placeholder="A short professional summary…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
            <Input id="linkedinUrl" name="linkedinUrl" defaultValue={initial.linkedinUrl} placeholder="https://linkedin.com/in/…" />
            <FieldError message={fieldErrors.linkedinUrl} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="githubUrl">GitHub URL</Label>
            <Input id="githubUrl" name="githubUrl" defaultValue={initial.githubUrl} placeholder="https://github.com/…" />
            <FieldError message={fieldErrors.githubUrl} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="portfolioUrl">Portfolio URL</Label>
            <Input id="portfolioUrl" name="portfolioUrl" defaultValue={initial.portfolioUrl} placeholder="https://…" />
            <FieldError message={fieldErrors.portfolioUrl} />
          </div>
        </CardContent>
      </Card>

      {/* Skills & preferences */}
      <Card>
        <CardHeader><CardTitle className="text-base">Skills & job preferences</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="skills">Skills (comma separated)</Label>
            <Input id="skills" name="skills" defaultValue={initial.skills} placeholder="TypeScript, React, Node.js, PostgreSQL, AWS" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="preferredJobTitles">Preferred job titles</Label>
            <Input id="preferredJobTitles" name="preferredJobTitles" defaultValue={initial.preferredJobTitles} placeholder="Backend Engineer, Full Stack Developer" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="preferredLocations">Preferred locations</Label>
            <Input id="preferredLocations" name="preferredLocations" defaultValue={initial.preferredLocations} placeholder="Bengaluru, Remote" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="preferredEmploymentTypes">Preferred employment types</Label>
            <Input id="preferredEmploymentTypes" name="preferredEmploymentTypes" defaultValue={initial.preferredEmploymentTypes} placeholder="FULL_TIME, CONTRACT" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expectedSalaryMin">Expected salary (min)</Label>
            <Input id="expectedSalaryMin" name="expectedSalaryMin" type="number" min={0} defaultValue={initial.expectedSalaryMin} placeholder="120000" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="expectedSalaryMax">Expected salary (max)</Label>
            <Input id="expectedSalaryMax" name="expectedSalaryMax" type="number" min={0} defaultValue={initial.expectedSalaryMax} placeholder="180000" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="achievements">Achievements (comma separated)</Label>
            <Input id="achievements" name="achievements" defaultValue={initial.achievements} placeholder="Hackathon winner 2024, …" />
          </div>
        </CardContent>
      </Card>

      {/* Experience */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Work experience</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={() => setExperience((a) => [...a, { id: uid(), title: "", company: "", location: "", startDate: "", endDate: "", description: "" }])}>
            <Plus /> Add role
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {experience.length === 0 && <p className="text-sm text-muted-foreground">No roles added yet.</p>}
          {experience.map((x) => (
            <div key={x.id} className="rounded-md border border-border p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input aria-label="Job title" placeholder="Job title" value={x.title} onChange={(e) => upd(setExperience, x.id, "title", e.target.value)} />
                <Input aria-label="Company" placeholder="Company" value={x.company} onChange={(e) => upd(setExperience, x.id, "company", e.target.value)} />
                <Input aria-label="Location" placeholder="Location" value={x.location} onChange={(e) => upd(setExperience, x.id, "location", e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Input aria-label="Start date" placeholder="Start (e.g. 2022-01)" value={x.startDate} onChange={(e) => upd(setExperience, x.id, "startDate", e.target.value)} />
                  <Input aria-label="End date" placeholder="End (blank = present)" value={x.endDate} onChange={(e) => upd(setExperience, x.id, "endDate", e.target.value)} />
                </div>
              </div>
              <Textarea aria-label="Description" className="mt-2" rows={2} placeholder="What did you do?" value={x.description} onChange={(e) => upd(setExperience, x.id, "description", e.target.value)} />
              <div className="mt-2 flex justify-end">
                <Button type="button" variant="ghost" size="sm" onClick={() => setExperience((a) => a.filter((y) => y.id !== x.id))}>
                  <Trash2 /> Remove
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Education */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Education</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={() => setEducation((a) => [...a, { id: uid(), degree: "", institution: "", startDate: "", endDate: "" }])}>
            <Plus /> Add education
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {education.length === 0 && <p className="text-sm text-muted-foreground">No education entries yet.</p>}
          {education.map((x) => (
            <div key={x.id} className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-4">
              <Input aria-label="Degree" placeholder="B.Tech Computer Science" value={x.degree} onChange={(e) => upd(setEducation, x.id, "degree", e.target.value)} />
              <Input aria-label="Institution" placeholder="Institution" value={x.institution} onChange={(e) => upd(setEducation, x.id, "institution", e.target.value)} />
              <Input aria-label="Start" placeholder="Start" value={x.startDate} onChange={(e) => upd(setEducation, x.id, "startDate", e.target.value)} />
              <div className="flex gap-2">
                <Input aria-label="End" placeholder="End" value={x.endDate} onChange={(e) => upd(setEducation, x.id, "endDate", e.target.value)} />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove" onClick={() => setEducation((a) => a.filter((y) => y.id !== x.id))}>
                  <Trash2 />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Projects */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Projects</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={() => setProjects((a) => [...a, { id: uid(), name: "", description: "", technologies: "", url: "" }])}>
            <Plus /> Add project
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {projects.length === 0 && <p className="text-sm text-muted-foreground">No projects yet.</p>}
          {projects.map((x) => (
            <div key={x.id} className="rounded-md border border-border p-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input aria-label="Project name" placeholder="Project name" value={x.name} onChange={(e) => upd(setProjects, x.id, "name", e.target.value)} />
                <Input aria-label="Technologies" placeholder="Technologies (comma separated)" value={x.technologies} onChange={(e) => upd(setProjects, x.id, "technologies", e.target.value)} />
              </div>
              <Textarea aria-label="Description" className="mt-2" rows={2} placeholder="What does it do?" value={x.description} onChange={(e) => upd(setProjects, x.id, "description", e.target.value)} />
              <div className="mt-2 flex items-center gap-2">
                <Input aria-label="URL" placeholder="https://…" value={x.url} onChange={(e) => upd(setProjects, x.id, "url", e.target.value)} />
                <Button type="button" variant="ghost" size="sm" onClick={() => setProjects((a) => a.filter((y) => y.id !== x.id))}>
                  <Trash2 /> Remove
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Certifications & languages */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Certifications</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={() => setCertifications((a) => [...a, { id: uid(), name: "", issuer: "", year: "" }])}>
              <Plus /> Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {certifications.length === 0 && <p className="text-sm text-muted-foreground">No certifications yet.</p>}
            {certifications.map((x) => (
              <div key={x.id} className="flex items-center gap-2">
                <Input aria-label="Certification" placeholder="AWS Solutions Architect" value={x.name} onChange={(e) => upd(setCertifications, x.id, "name", e.target.value)} />
                <Input aria-label="Issuer" placeholder="Issuer" className="w-32" value={x.issuer} onChange={(e) => upd(setCertifications, x.id, "issuer", e.target.value)} />
                <Input aria-label="Year" placeholder="2024" className="w-20" value={x.year} onChange={(e) => upd(setCertifications, x.id, "year", e.target.value)} />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove" onClick={() => setCertifications((a) => a.filter((y) => y.id !== x.id))}>
                  <Trash2 />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Languages</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={() => setLanguages((a) => [...a, { id: uid(), language: "", proficiency: "" }])}>
              <Plus /> Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {languages.length === 0 && <p className="text-sm text-muted-foreground">No languages yet.</p>}
            {languages.map((x) => (
              <div key={x.id} className="flex items-center gap-2">
                <Input aria-label="Language" placeholder="English" value={x.language} onChange={(e) => upd(setLanguages, x.id, "language", e.target.value)} />
                <Input aria-label="Proficiency" placeholder="Native / Fluent / Basic" className="w-40" value={x.proficiency} onChange={(e) => upd(setLanguages, x.id, "proficiency", e.target.value)} />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove" onClick={() => setLanguages((a) => a.filter((y) => y.id !== x.id))}>
                  <Trash2 />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save />}
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
