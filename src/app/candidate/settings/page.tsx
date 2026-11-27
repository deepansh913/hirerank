import { requireCandidate } from "@/lib/auth/guards";
import { PageHeader } from "@/components/shared";
import { AccountSettings } from "@/components/settings/account-settings";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function CandidateSettingsPage() {
  await requireCandidate();
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Security and your personal data." />
      <AccountSettings exportHref="/api/candidate/export" />
    </div>
  );
}
