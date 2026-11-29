"use client";

// Lazy wrappers around the recharts-based charts. recharts is ~100 kB of
// client JS — loading it only when the analytics page is actually viewed
// keeps it out of every other route's bundle. SSR is disabled for the chart
// bodies (they need measured container widths); a skeleton shows meanwhile.

import dynamic from "next/dynamic";

const chartLoading = () => (
  <div className="flex h-64 items-center justify-center rounded-md border border-border bg-muted/30 text-xs text-muted-foreground">
    Loading chart…
  </div>
);

export const FunnelChart = dynamic(() => import("./analytics-charts").then((m) => m.FunnelChart), { ssr: false, loading: chartLoading });
export const TrendChart = dynamic(() => import("./analytics-charts").then((m) => m.TrendChart), { ssr: false, loading: chartLoading });
export const ByJobChart = dynamic(() => import("./analytics-charts").then((m) => m.ByJobChart), { ssr: false, loading: chartLoading });
export const StatusPieChart = dynamic(() => import("./analytics-charts").then((m) => m.StatusPieChart), { ssr: false, loading: chartLoading });