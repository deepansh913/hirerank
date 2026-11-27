import { prisma } from "@/lib/db/prisma";
import { requireHRCompany } from "@/lib/auth/guards";
import { PageHeader } from "@/components/shared";
import { CompanyForm } from "@/components/hr/company-form";

export const metadata = { title: "Company" };
export const dynamic = "force-dynamic";

export default async function CompanyPage() {
  const { companyId } = await requireHRCompany();
  const company = await prisma.company.findUniqueOrThrow({ where: { id: companyId } });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company profile"
        description="This information is shown to candidates on your job postings."
      />
      <CompanyForm
        initial={{
          name: company.name,
          description: company.description ?? "",
          website: company.website ?? "",
          industry: company.industry ?? "",
          location: company.location ?? "",
          size: company.size ?? "",
          contactEmail: company.contactEmail ?? "",
        }}
      />
    </div>
  );
}
