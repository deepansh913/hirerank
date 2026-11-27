import { Suspense } from "react";
import { AuthForm } from "@/components/forms/auth-form";

export const metadata = { title: "Create recruiter account" };

export default function HrRegisterPage() {
  return (
    <Suspense>
      <AuthForm
        mode="register"
        role="hr"
        title="Create your recruiter account"
        description="Publish jobs and rank applicants with explainable match scores."
        endpoint="/api/auth/hr/register"
        submitLabel="Create account"
        fields={[
          { name: "name", label: "Full name", placeholder: "Grace Hopper", autoComplete: "name" },
          { name: "email", label: "Work email", type: "email", placeholder: "you@company.com", autoComplete: "email" },
          { name: "companyName", label: "Company name", placeholder: "Acme Inc.", autoComplete: "organization" },
          { name: "jobTitle", label: "Your job title", placeholder: "Talent Acquisition Lead", autoComplete: "organization-title" },
          { name: "password", label: "Password", type: "password", placeholder: "Min. 8 chars, upper+lower+digit", autoComplete: "new-password" },
          { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" },
        ]}
        altLink="/auth/hr/login"
        altLabel="Already have an account?"
      />
    </Suspense>
  );
}
