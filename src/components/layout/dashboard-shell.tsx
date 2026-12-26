"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Briefcase,
  Sparkles,
  Compass,
  Bookmark,
  Users,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageTransition } from "@/components/ui/motion";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";

const SIDEBAR_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Trips", href: "/trips", icon: Briefcase },
  { label: "AI Planner", href: "/ai-planner", icon: Sparkles },
  { label: "Explore", href: "/explore", icon: Compass },
  { label: "Saved Places", href: "/saved", icon: Bookmark },
  { label: "Group Trips", href: "/groups", icon: Users },
  { label: "Profile", href: "/profile", icon: User },
  { label: "Settings", href: "/settings", icon: Settings },
];

interface DashboardShellProps {
  user: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  } | null;
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
    router.refresh();
  }

  const initials = (user?.name || user?.email || "TM")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-cream">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-forest/10 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-forest/10 px-6">
          <Logo />
        </div>

        <div className="px-4 pt-5">
          <Button asChild className="w-full justify-center">
            <Link href="/trips/new">
              <Plus className="h-4 w-4" />
              New Trip
            </Link>
          </Button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Dashboard navigation">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-forest text-white shadow-sm"
                    : "text-ink-muted hover:bg-forest/5 hover:text-forest"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-forest/10 p-4">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar className="h-9 w-9">
                  {user.avatar && <AvatarImage src={user.avatar} alt={user.name || "User"} />}
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user.name || "Traveler"}
                  </p>
                  <p className="truncate text-xs text-ink-subtle">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-forest/5 hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Button variant="outline" asChild className="w-full">
              <Link href="/login">Sign In</Link>
            </Button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-forest/10 px-5">
              <Logo />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-ink-muted hover:bg-forest/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium",
                      active
                        ? "bg-forest text-white"
                        : "text-ink-muted hover:bg-forest/5 hover:text-forest"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-forest/10 p-4">
              {user ? (
                <Button
                  variant="outline"
                  onClick={handleSignOut}
                  className="w-full justify-center"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              ) : (
                <Button asChild className="w-full justify-center">
                  <Link href="/login">Sign In</Link>
                </Button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-forest/10 bg-cream/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="rounded-xl border border-forest/15 bg-white p-2 text-forest"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo />
          <Button size="sm" asChild>
            <Link href="/ai-planner">
              <Sparkles className="h-3.5 w-3.5" />
              AI Plan
            </Link>
          </Button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
