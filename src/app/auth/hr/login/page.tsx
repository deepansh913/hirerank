import { Suspense } from "react";
import { AuthForm } from "@/components/forms/auth-form";

export const metadata = { title: "Recruiter sign in" };

export default function HrLoginPage() {
  return (
    <Suspense>
      <AuthForm
        mode="login"
        role="hr"
        title="Recruiter sign in"
        description="Sign in to manage jobs, applicants and your hiring pipeline."
        endpoint="/api/auth/hr/login"
        submitLabel="Sign in"
        fields={[
          { name: "email", label: "Work email", type: "email", placeholder: "you@company.com", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
        altLink="/auth/hr/register"
        altLabel="New company on HireRank?"
      />
    </Suspense>
  );
}
