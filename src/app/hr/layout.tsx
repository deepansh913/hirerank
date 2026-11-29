import { redirect } from "next/navigation";
import { requireHR } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";

export default async function HrLayout({ children }: { children: React.ReactNode }) {
  let session;
  try {
    session = await requireHR();
  } catch {
    redirect("/auth/hr/login");
  }
  // Notifications are fetched client-side by the header bell (see
  // /api/notifications) so this layout never blocks the page render on them.
  return (
    <AppShell role="HR" userName={session.name} userEmail={session.email}>
      {children}
    </AppShell>
  );
}