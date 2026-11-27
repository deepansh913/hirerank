"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/shared";
import { toast } from "sonner";

export interface AuthField {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  optional?: boolean;
}

export function AuthForm({
  mode,
  role,
  title,
  description,
  fields,
  submitLabel,
  endpoint,
  altLink,
  altLabel,
}: {
  mode: "login" | "register";
  role: "candidate" | "hr";
  title: string;
  description: string;
  fields: AuthField[];
  submitLabel: string;
  endpoint: string;
  altLink: string;
  altLabel: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const set = (name: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [name]: e.target.value }));
    setFieldErrors((fe) => ({ ...fe, [name]: "" }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          terms: values.terms === "on" ? true : values.terms === "true" ? true : Boolean(values.terms),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setFormError(data.error ?? "Something went wrong.");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        return;
      }
      toast.success(mode === "login" ? "Welcome back!" : "Account created!");
      const next = searchParams.get("next");
      router.push(next && next.startsWith("/") ? next : data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <Link href="/" className="mb-2 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-bold">
              H
            </span>
            <span className="font-semibold tracking-tight">HireRank</span>
          </Link>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {formError && (
              <div
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {formError}
              </div>
            )}
            {fields.map((f) => {
              const isPassword = f.type === "password";
              return (
                <div key={f.name} className="space-y-1.5">
                  <Label htmlFor={f.name}>
                    {f.label}
                    {f.optional && <span className="ml-1 text-xs font-normal text-muted-foreground">(optional)</span>}
                  </Label>
                  <div className="relative">
                    <Input
                      id={f.name}
                      name={f.name}
                      type={isPassword ? (showPassword ? "text" : "password") : (f.type ?? "text")}
                      placeholder={f.placeholder}
                      autoComplete={f.autoComplete}
                      value={values[f.name] ?? ""}
                      onChange={set(f.name)}
                      aria-invalid={Boolean(fieldErrors[f.name])}
                      required={!f.optional}
                    />
                    {isPassword && (
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    )}
                  </div>
                  <FieldError message={fieldErrors[f.name]} />
                </div>
              );
            })}
            {mode === "register" && (
              <div className="flex items-start gap-2">
                <input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-input"
                  checked={values.terms === "on"}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, terms: e.target.checked ? "on" : "" }));
                    setFieldErrors((fe) => ({ ...fe, terms: "" }));
                  }}
                  required
                />
                <Label htmlFor="terms" className="text-xs font-normal leading-relaxed text-muted-foreground">
                  I agree to the{" "}
                  <Link href="/terms" className="underline" target="_blank">Terms of Service</Link> and{" "}
                  <Link href="/privacy" className="underline" target="_blank">Privacy Policy</Link>.
                </Label>
              </div>
            )}
            {mode === "register" && <FieldError message={fieldErrors.terms} />}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {loading ? "Please wait…" : submitLabel}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {altLabel}{" "}
            <Link href={altLink} className="font-medium text-foreground underline">
              {mode === "login" ? "Create an account" : "Sign in"}
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {role === "candidate" ? (
              <>Recruiting? <Link href="/auth/hr/login" className="underline">HR sign in</Link></>
            ) : (
              <>Looking for a job? <Link href="/auth/candidate/login" className="underline">Candidate sign in</Link></>
            )}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
