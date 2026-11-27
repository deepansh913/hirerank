import { PageHeader } from "@/components/shared";

export const metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeader title="Terms of Service" description="The rules for using HireRank." />
      <div className="space-y-5 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="mb-1 font-semibold text-foreground">1. Accounts</h2>
          <p>
            You must provide accurate information when registering. Candidate accounts are for
            job seekers; HR accounts are for recruiters acting on behalf of their company. You are
            responsible for keeping your credentials confidential.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">2. Acceptable use</h2>
          <p>
            Do not upload malicious files, attempt to access other users&apos; data, scrape the
            platform, or use the service for unlawful discrimination. Match scores must not be
            used as the sole basis for employment decisions.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">3. Automated scoring</h2>
          <p>
            HireRank provides explainable match scores as decision support. HireRank does not make
            hiring decisions and is not responsible for decisions made by recruiters. Scores may
            be unavailable when a resume cannot be parsed; in that case the application remains
            reviewable manually.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">4. Data &amp; retention</h2>
          <p>
            You may export or delete your own data at any time. Application records submitted to a
            company are retained for that company&apos;s recruitment history unless the company
            deletes them; deleting your account removes your resume files and personal profile.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">5. Local development software</h2>
          <p>
            HireRank is provided for local development and evaluation. For production deployment,
            use HTTPS, persistent storage, secure secret management, database backups and proper
            email configuration as described in the README.
          </p>
        </section>
      </div>
    </div>
  );
}
