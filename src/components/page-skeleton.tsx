// Shared loading skeletons — shown instantly while a dynamic page streams in
// (Next.js App Router loading.tsx convention). Perceived speed win: the shell
// paints immediately instead of a blank screen.

export function PageSkeleton({ title }: { title?: string }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      {title && <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>}
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-lg border border-border bg-muted/40" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-lg border border-border bg-muted/40" />
          <div className="h-44 animate-pulse rounded-lg border border-border bg-muted/40" />
        </div>
        <div className="h-64 animate-pulse rounded-lg border border-border bg-muted/40" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="flex h-[calc(100vh-3.5rem)]" aria-busy="true">
      <div className="hidden w-64 shrink-0 animate-pulse border-r border-border bg-card md:block" />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="h-9 w-64 animate-pulse rounded-full bg-muted/40" />
        <div className="mx-auto h-40 w-full max-w-2xl animate-pulse rounded-lg border border-border bg-muted/30" />
        <div className="mx-auto h-12 w-full max-w-2xl animate-pulse rounded-md bg-muted/40" />
      </div>
      <span className="sr-only">Loading the Career Copilot…</span>
    </div>
  );
}