"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { StaffPermissions, UserProfile } from "@/types/database";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { signOut } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase/client";
import { cn } from "@/lib/utils";

export interface AdminAlertItem {
  id: string;
  level: "warning" | "danger" | "info";
  title: string;
  href: string;
}

const NAV_ITEMS: Array<{
  key: keyof StaffPermissions;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "dashboard", href: "/admin", label: "Overview", icon: LayoutDashboard },
  { key: "users", href: "/admin/users", label: "Users", icon: Users },
  { key: "signals", href: "/admin/signals", label: "Signals", icon: Activity },
  { key: "announcements", href: "/admin/announcements", label: "Announcements", icon: Bell },
  { key: "releases", href: "/admin/releases", label: "App Releases", icon: Download },
  { key: "packages", href: "/admin/packages", label: "Packages & Coupons", icon: Package },
  { key: "payments", href: "/admin/payments", label: "Payments", icon: CreditCard },
  { key: "content", href: "/admin/content", label: "Site CMS", icon: FileText },
  { key: "support", href: "/admin/support", label: "Support Inbox", icon: LifeBuoy },
  { key: "team", href: "/admin/team", label: "Admin Team", icon: UserCheck },
  { key: "security", href: "/admin/security", label: "Security & Logs", icon: Shield },
  { key: "settings", href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  profile,
  permissions,
  alerts,
  children,
}: {
  profile: UserProfile;
  permissions: StaffPermissions;
  alerts: AdminAlertItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const visibleLinks = NAV_ITEMS.filter((i) => permissions[i.key]);

  const logout = async () => {
    try {
      await signOut(getClientAuth());
    } catch {
      // Ignore client signOut errors
    }
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-white/[0.08] bg-[#070709]/95 backdrop-blur-xl sticky top-0 h-screen transition-all duration-200 shrink-0",
          collapsed ? "w-20" : "w-64"
        )}
      >
        <div className="h-16 px-4 border-b border-white/[0.08] flex items-center justify-between">
          <Link href="/admin" className="overflow-hidden">
            <BlazeLogo showText={!collapsed} size="sm" />
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white"
            aria-label="Collapse sidebar"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-gradient-to-r from-blaze-600/25 to-blaze-600/5 text-white border border-blaze-500/35"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-blaze-400" : "text-zinc-500"
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-2">
          {!collapsed && (
            <div className="rounded-xl bg-white/[0.03] px-3 py-2 text-xs">
              <p className="font-semibold text-white truncate">
                {profile.full_name || "Administrator"}
              </p>
              <p className="text-[11px] text-zinc-500 truncate">{profile.email}</p>
            </div>
          )}
          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 py-2 text-xs text-zinc-300"
          >
            {collapsed ? "App" : "Member View"}
          </Link>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blaze-600/15 hover:bg-blaze-600/25 border border-blaze-500/30 py-2 text-xs font-semibold text-blaze-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            {!collapsed && "Sign Out"}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#070709] border-r border-white/10 h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-6">
              <BlazeLogo size="sm" />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {visibleLinks.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
                      active
                        ? "bg-blaze-600/20 text-white border border-blaze-500/35"
                        : "text-zinc-400 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 text-blaze-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="pt-3 mt-3 border-t border-white/10 space-y-2">
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 py-2 text-xs text-zinc-300"
              >
                Member View
              </Link>
              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-blaze-600/15 border border-blaze-500/30 py-2 text-xs font-semibold text-blaze-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-white/[0.08] bg-[#060608]/85 backdrop-blur-xl px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-zinc-400 hover:bg-white/10 shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 sm:gap-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-3 py-2 text-xs text-zinc-400 w-full max-w-[210px] sm:max-w-xs justify-between transition min-w-0"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 text-blaze-400 shrink-0" />
                <span className="truncate">Quick search...</span>
              </span>
              <kbd className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/60 border border-white/10 shrink-0">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3 relative shrink-0">
            <button
              type="button"
              onClick={() => setBellOpen((b) => !b)}
              className="relative rounded-xl p-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300"
              aria-label="System Alerts"
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-blaze-600 font-mono text-[10px] font-bold flex items-center justify-center">
                  {alerts.length}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 w-[calc(100vw-1.5rem)] sm:w-80 glass-card rounded-2xl border border-white/15 p-3 shadow-2xl z-50">
                <div className="flex items-center justify-between px-2 pb-2 border-b border-white/10">
                  <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                    System Alerts
                  </span>
                  <button
                    onClick={() => setBellOpen(false)}
                    className="text-zinc-500 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-2 space-y-1.5 max-h-64 overflow-y-auto">
                  {alerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-zinc-500">
                      All systems nominal.
                    </p>
                  ) : (
                    alerts.map((a) => (
                      <Link
                        key={a.id}
                        href={a.href}
                        onClick={() => setBellOpen(false)}
                        className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-white/5 text-xs transition"
                      >
                        <AlertTriangle
                          className={cn(
                            "h-4 w-4 shrink-0 mt-0.5",
                            a.level === "danger"
                              ? "text-blaze-400"
                              : "text-amber-400"
                          )}
                        />
                        <span className="text-zinc-200">{a.title}</span>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
