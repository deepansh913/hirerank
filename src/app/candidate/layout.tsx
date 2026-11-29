import { redirect } from "next/navigation";
import { requireCandidate } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/app-shell";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  let session;
  try {
    session = await requireCandidate();
  } catch {
    redirect("/auth/candidate/login");
  }
  // Notifications are fetched client-side by the header bell (see
  // /api/notifications) so this layout never blocks the page render on them.
  return (
    <AppShell role="CANDIDATE" userName={session.name} userEmail={session.email}>
      {children}
    </AppShell>
  );
}