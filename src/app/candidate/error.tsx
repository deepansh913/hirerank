"use client";

import * as React from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// Route-level error boundary for the candidate area. Without this, a failed
// render leaves the loading skeleton on screen forever with no explanation.
export default function CandidateError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[candidate]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <AlertTriangle className="mx-auto mb-4 size-10 text-destructive" />
      <h2 className="text-lg font-semibold">This page didn’t load</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Something went wrong while rendering. This is usually temporary — try again. If it keeps happening,
        the server may be restarting.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted-foreground">Reference: {error.digest}</p>
      )}
      <div className="mt-6 flex justify-center gap-2">
        <Button onClick={reset}>
          <RotateCw className="size-4" /> Try again
        </Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </div>
    </div>
  );
}