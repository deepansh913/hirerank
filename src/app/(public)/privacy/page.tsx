import { PageHeader } from "@/components/shared";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <PageHeader title="Privacy Policy" description="How HireRank handles your data." />
      <div className="space-y-5 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="mb-1 font-semibold text-foreground">1. What we collect</h2>
          <p>
            Account information (name, email, hashed password, role), candidate profile data,
            uploaded resume files and their extracted text, job postings, applications, scores,
            notes, interviews, notifications and audit logs.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">2. How resumes are processed</h2>
          <p>
            When you upload a resume, HireRank extracts its text locally on the server, parses
            structured fields, and uses the text to compute match scores against job postings you
            apply to. Resume files are stored outside the public web root under random
            server-generated filenames and are only served through authenticated, authorization-
            checked download routes. Resume content is never sent to an external AI API; if you
            configure a <em>local</em> Ollama model, only the local machine processes it.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">3. Who can see your data</h2>
          <p>
            Candidates see only their own profile, resumes, applications and notifications.
            Recruiters see only their own company&apos;s jobs and the applications to those jobs
            (including the applicant&apos;s resume and parsed data). All access is enforced on the
            server, not just hidden in the interface.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">4. Your rights</h2>
          <p>
            You can export your data at any time from Settings (JSON download), change your
            password, and delete your account. Deleting your account removes your profile, resume
            files and personal data; application records are retained for the hiring company&apos;s
            history in anonymised form.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">5. Security</h2>
          <p>
            Passwords are hashed with bcrypt. Sessions are signed JWTs stored in HTTP-only
            cookies. Sensitive endpoints are rate-limited, inputs are validated with Zod, and
            CSV exports are sanitised against spreadsheet formula injection.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-semibold text-foreground">6. Fairness in automated scoring</h2>
          <p>
            Match scores are computed only from skills, experience, role-relevant keywords and
            project evidence extracted from resume text. The engine never scores on gender,
            religion, caste, ethnicity, appearance, disability, age, marital status, nationality
            or name-based assumptions. Scores are decision support, not hiring decisions.
          </p>
        </section>
      </div>
    </div>
  );
}
