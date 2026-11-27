import { PageHeader } from "@/components/shared";
import { JobForm } from "@/components/hr/job-form";
import { emptyJobFormValues } from "@/lib/job-utils";
import { requireHRCompany } from "@/lib/auth/guards";

export const metadata = { title: "New Job" };
export const dynamic = "force-dynamic";

export default async function NewJobPage() {
  await requireHRCompany();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Post a new job"
        description="Save as draft to review later, or publish immediately to open applications."
      />
      <JobForm initial={emptyJobFormValues()} />
    </div>
  );
}
