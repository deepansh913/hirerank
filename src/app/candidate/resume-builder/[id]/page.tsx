import { notFound } from "next/navigation";
import { requireCandidateProfile } from "@/lib/auth/guards";
import { getResumeDocument, parseResumeContent } from "@/services/resume-builder/service";
import { ResumeBuilderEditor } from "@/components/candidate/resume-builder-editor";

export const metadata = { title: "Edit resume" };
export const dynamic = "force-dynamic";

export default async function ResumeEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { candidateId } = await requireCandidateProfile();
  const { id } = await params;

  let doc;
  try {
    doc = await getResumeDocument(candidateId, id);
  } catch {
    notFound();
  }
  // Content was validated on write; re-validate defensively for rendering.
  const content = parseResumeContent(doc.content);

  return (
    <ResumeBuilderEditor
      resumeId={doc.id}
      initialTitle={doc.title}
      initialTemplate={doc.template}
      initialContent={content}
    />
  );
}