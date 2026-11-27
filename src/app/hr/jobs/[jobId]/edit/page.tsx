import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader } from "@/components/shared";
import { JobForm } from "@/components/hr/job-form";
import { jobToFormValues } from "@/lib/job-utils";

export const metadata = { title: "Edit Job" };
export const dynamic = "force-dynamic";

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { companyId } = await requireHRCompany();
  const { jobId } = await params;
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.companyId !== companyId) notFound();

  return (
    <div className="space-y-6">
      <PageHeader title={`Edit: ${job.title}`} description="Changes apply immediately. Published jobs stay visible to candidates." />
      <JobForm initial={jobToFormValues(job)} jobId={job.id} />
    </div>
  );
}
