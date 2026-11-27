import { requireHR } from "@/lib/auth/guards";
import { PageHeader } from "@/components/shared";
import { AccountSettings } from "@/components/settings/account-settings";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function HrSettingsPage() {
  await requireHR();
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Security and your account. Company data export is available from the Analytics page." />
      <AccountSettings exportHref="/api/hr/analytics/export" />
    </div>
  );
}
