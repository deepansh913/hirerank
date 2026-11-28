import Link from "next/link";
import { FileText, PenLine } from "lucide-react";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { listResumeDocuments } from "@/services/resume-builder/service";
import { PageHeader, EmptyState } from "@/components/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NewResumeDialog } from "@/components/candidate/new-resume-dialog";
import { DeleteResumeButton } from "@/components/candidate/delete-resume-button";
import { timeAgo } from "@/lib/utils";

export const metadata = { title: "Resume Maker" };
export const dynamic = "force-dynamic";

export default async function ResumeBuilderPage() {
  const { candidateId } = await requireCandidateProfile();
  const docs = await listResumeDocuments(candidateId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Maker"
        description="Build a clean, ATS-friendly resume from scratch — or start from your profile. Export to PDF with your browser's print dialog."
        actions={<NewResumeDialog />}
      />

      {docs.length === 0 ? (
        <EmptyState
          icon={<PenLine className="size-8" />}
          title="No resumes yet"
          description="Create your first resume. You can start blank or prefill everything from your HireRank profile."
          actionHref="/candidate/resumes"
          actionLabel="Upload an existing resume instead"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {docs.map((d) => (
            <Card key={d.id} className="transition-colors hover:border-primary/60">
              <CardContent className="pt-4">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/candidate/resume-builder/${d.id}`} className="min-w-0 flex-1">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <FileText className="size-4 text-primary" /> {d.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <Badge variant="secondary">{d.template}</Badge> · updated {timeAgo(d.updatedAt)}
                    </p>
                  </Link>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/candidate/resume-builder/${d.id}`}>Edit</Link>
                    </Button>
                    <DeleteResumeButton resumeId={d.id} title={d.title} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Tip: resumes you build here are documents for you to export and share. To be scored against jobs,
        upload the exported PDF on the <Link href="/candidate/resumes" className="underline">Resumes</Link> page.
      </p>
    </div>
  );
}