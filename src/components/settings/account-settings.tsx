"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, KeyRound, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/shared";
import { changePasswordAction, deleteAccountAction } from "@/actions/account";

export function AccountSettings({ exportHref }: { exportHref: string }) {
  const router = useRouter();
  const [pwPending, startPwTransition] = React.useTransition();
  const [pwError, setPwError] = React.useState<string | null>(null);
  const [pwFieldErrors, setPwFieldErrors] = React.useState<Record<string, string>>({});

  const [delPending, startDelTransition] = React.useTransition();
  const [confirmText, setConfirmText] = React.useState("");

  const onPasswordSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwError(null);
    setPwFieldErrors({});
    const fd = new FormData(e.currentTarget);
    startPwTransition(async () => {
      const res = await changePasswordAction(fd);
      if (!res.ok) {
        setPwError(res.error);
        if (res.fieldErrors) setPwFieldErrors(res.fieldErrors);
        toast.error(res.error);
      } else {
        toast.success(res.message ?? "Password updated.");
        (e.target as HTMLFormElement).reset();
      }
    });
  };

  const onDelete = () => {
    if (confirmText !== "DELETE") return;
    startDelTransition(async () => {
      const res = await deleteAccountAction();
      if (!res.ok) {
        toast.error(res.error);
      } else {
        toast.success("Account deleted. Goodbye!");
        router.push("/");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><KeyRound className="size-4" /> Change password</CardTitle>
          <CardDescription>Use a strong password with upper/lowercase letters and a number (min 8 characters).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onPasswordSubmit} className="space-y-4">
            {pwError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                {pwError}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
                <FieldError message={pwFieldErrors.currentPassword} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New password</Label>
                <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required />
                <FieldError message={pwFieldErrors.newPassword} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
                <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
                <FieldError message={pwFieldErrors.confirmPassword} />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={pwPending}>
                {pwPending && <Loader2 className="size-4 animate-spin" />}
                {pwPending ? "Updating…" : "Update password"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Download className="size-4" /> Export my data</CardTitle>
          <CardDescription>
            Download a JSON copy of your profile, resumes metadata, applications, saved jobs and notifications.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" asChild>
            <a href={exportHref} download>
              <Download className="size-4" /> Download my data (JSON)
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-destructive"><Trash2 className="size-4" /> Delete account</CardTitle>
          <CardDescription>
            Permanently deletes your account, profile, resume files and notifications. Applications sent to employers are
            kept in their history but anonymised. This cannot be undone. Type <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">DELETE</code> to confirm.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            aria-label="Type DELETE to confirm account deletion"
          />
          <div className="flex justify-end">
            <Button variant="destructive" onClick={onDelete} disabled={delPending || confirmText !== "DELETE"}>
              {delPending && <Loader2 className="size-4 animate-spin" />}
              {delPending ? "Deleting…" : "Delete my account permanently"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
