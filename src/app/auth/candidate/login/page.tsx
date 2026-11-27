import { Suspense } from "react";
import { AuthForm } from "@/components/forms/auth-form";

export const metadata = { title: "Candidate sign in" };

export default function CandidateLoginPage() {
  return (
    <Suspense>
      <AuthForm
        mode="login"
        role="candidate"
        title="Candidate sign in"
        description="Welcome back. Sign in to track applications and discover jobs."
        endpoint="/api/auth/candidate/login"
        submitLabel="Sign in"
        fields={[
          { name: "email", label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
        altLink="/auth/candidate/register"
        altLabel="New to HireRank?"
      />
    </Suspense>
  );
}
