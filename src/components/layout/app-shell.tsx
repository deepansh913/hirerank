"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, User, FileText, Briefcase, Send, Bookmark, Bell, Settings,
  Building2, PlusCircle, Users, Columns3, BarChart3, GitCompare, Map, Sparkles, PenLine, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NotificationBell, type NotificationItem } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const CANDIDATE_NAV: NavItem[] = [
  { href: "/candidate/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/candidate/profile", label: "Profile", icon: User },
  { href: "/candidate/resumes", label: "Resumes", icon: FileText },
  { href: "/candidate/resume-builder", label: "Resume Maker", icon: PenLine },
  { href: "/candidate/jobs", label: "Find Jobs", icon: Briefcase },
  { href: "/candidate/roadmaps", label: "Roadmaps", icon: Map },
  { href: "/candidate/assistant", label: "Career Copilot", icon: Sparkles },
  { href: "/candidate/applications", label: "Applications", icon: Send },
  { href: "/candidate/saved-jobs", label: "Saved Jobs", icon: Bookmark },
  { href: "/candidate/notifications", label: "Notifications", icon: Bell },
  { href: "/candidate/settings", label: "Settings", icon: Settings },
];

const HR_NAV: NavItem[] = [
  { href: "/hr/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/hr/company", label: "Company", icon: Building2 },
  { href: "/hr/jobs", label: "Jobs", icon: Briefcase },
  { href: "/hr/jobs/new", label: "Post a Job", icon: PlusCircle },
  { href: "/hr/pipeline", label: "Pipeline", icon: Columns3 },
  { href: "/hr/compare", label: "Compare", icon: GitCompare },
  { href: "/hr/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/hr/notifications", label: "Notifications", icon: Bell },
  { href: "/hr/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  role,
  userName,
  userEmail,
  notifications,
  unreadCount,
  children,
}: {
  role: "CANDIDATE" | "HR";
  userName: string;
  userEmail: string;
  notifications?: NotificationItem[];
  unreadCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const nav = role === "CANDIDATE" ? CANDIDATE_NAV : HR_NAV;
  const settingsHref = role === "CANDIDATE" ? "/candidate/settings" : "/hr/settings";
  const centerHref = role === "CANDIDATE" ? "/candidate/notifications" : "/hr/notifications";
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-60 shrink-0 border-r border-border bg-card transition-transform lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center border-b border-border px-5">
          <Link href={role === "CANDIDATE" ? "/candidate/dashboard" : "/hr/dashboard"} className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Users className="size-4" />
            </span>
            <span className="text-lg font-semibold tracking-tight">HireRank</span>
          </Link>
        </div>
        <nav className="space-y-1 p-3" aria-label="Main navigation">
          {nav.map((item) => {
            const active = pathname === item.href || (item.href !== "/candidate/dashboard" && item.href !== "/hr/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">
            {role === "CANDIDATE" ? "Candidate workspace" : "Recruiter workspace"}
          </p>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-4 backdrop-blur lg:px-6">
          <button
            className="rounded-md p-2 hover:bg-accent lg:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
          </button>
          <div className="flex-1" />
          <ThemeToggle />
          <NotificationBell notifications={notifications} unreadCount={unreadCount} centerHref={centerHref} />
          <UserMenu name={userName} email={userEmail} settingsHref={settingsHref} />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 lg:p-6">{children}</main>
        <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
          HireRank — explainable resume matching. Scores are decision support; a human always makes the hiring decision.
        </footer>
      </div>
    </div>
  );
}
