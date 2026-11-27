import { Suspense } from "react";
import { AuthForm } from "@/components/forms/auth-form";

export const metadata = { title: "Create candidate account" };

export default function CandidateRegisterPage() {
  return (
    <Suspense>
      <AuthForm
        mode="register"
        role="candidate"
        title="Create your candidate account"
        description="Upload resumes, apply to jobs and get explainable match feedback."
        endpoint="/api/auth/candidate/register"
        submitLabel="Create account"
        fields={[
          { name: "name", label: "Full name", placeholder: "Ada Lovelace", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
          { name: "phone", label: "Phone number", type: "tel", placeholder: "+1 555 000 1234", optional: true, autoComplete: "tel" },
          { name: "password", label: "Password", type: "password", placeholder: "Min. 8 chars, upper+lower+digit", autoComplete: "new-password" },
          { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password" },
        ]}
        altLink="/auth/candidate/login"
        altLabel="Already have an account?"
      />
    </Suspense>
  );
}
