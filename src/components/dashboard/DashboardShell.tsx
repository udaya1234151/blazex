"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Calculator,
  Crown,
  Download,
  History,
  Inbox,
  LogOut,
  Menu,
  MessageCircle,
  Shield,
  Sparkles,
  User,
  X,
} from "lucide-react";
import type { SiteSettings, UserProfile } from "@/types/database";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { signOut } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase/client";
import { cn, getDaysRemaining } from "@/lib/utils";
import { useToast } from "@/components/providers/ToastProvider";

export function DashboardShell({
  profile,
  isAdmin,
  isPremiumActive,
  unreadCount,
  pinnedBanner,
  settings,
  children,
}: {
  profile: UserProfile;
  isAdmin: boolean;
  isPremiumActive: boolean;
  unreadCount: number;
  pinnedBanner: { title: string; body: string } | null;
  settings: SiteSettings;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  const daysLeft = getDaysRemaining(profile.expiry_date, profile.is_lifetime);
  const showRenewalBanner =
    isPremiumActive &&
    !profile.is_lifetime &&
    daysLeft !== null &&
    daysLeft <= 7;

  const navItems = [
    { href: "/dashboard", label: "Signal Terminal", icon: Activity },
    { href: "/dashboard/history", label: "Signal History", icon: History },
    {
      href: "/dashboard/inbox",
      label: "Inbox",
      icon: Inbox,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      href: "/dashboard/downloads",
      label: "Android APK",
      icon: Download,
      premiumLock: !isPremiumActive,
    },
    { href: "/dashboard/tools", label: "Money Manager", icon: Calculator },
    { href: "/dashboard/upgrade", label: "Membership", icon: Sparkles },
    { href: "/dashboard/profile", label: "Profile", icon: User },
  ];

  const handleLogout = async () => {
    try {
      await signOut(getClientAuth());
    } catch {
      // Ignore client signOut errors
    }
    await fetch("/api/auth/session", { method: "DELETE" });
    toast({ type: "info", title: "Signed out of terminal" });
    router.push("/login");
    router.refresh();
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link href="/" className="block px-2 py-2 mb-6">
          <BlazeLogo />
        </Link>

        {/* Membership Pill */}
        <div
          className={cn(
            "mb-6 rounded-xl p-3.5 border",
            isPremiumActive
              ? "glass-card-red border-blaze-500/40"
              : "bg-white/[0.03] border-white/10"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
              {isPremiumActive ? (
                <Crown className="h-3.5 w-3.5 text-blaze-400" />
              ) : (
                <Shield className="h-3.5 w-3.5 text-zinc-400" />
              )}
              {isAdmin
                ? "ADMIN"
                : profile.is_lifetime
                ? "LIFETIME VIP"
                : isPremiumActive
                ? profile.plan || "PREMIUM"
                : "FREE TIER"}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-400 truncate">
            {profile.full_name || profile.email}
          </p>
          {isPremiumActive && (
            <p className="mt-1 font-mono text-[11px] text-emerald-400">
              {profile.is_lifetime
                ? "Permanent License"
                : `${daysLeft} day${daysLeft === 1 ? "" : "s"} remaining`}
            </p>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-gradient-to-r from-blaze-600/25 to-blaze-600/5 text-white border border-blaze-500/35"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-blaze-400" : "text-zinc-500"
                    )}
                  />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-blaze-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
                {item.premiumLock && (
                  <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-white/10 text-zinc-400">
                    PRO
                  </span>
                )}
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin"
              className="mt-3 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-blaze-400 bg-blaze-600/10 border border-blaze-500/30 hover:bg-blaze-600/20 transition"
            >
              <Shield className="h-4 w-4" />
              Admin Command Center
            </Link>
          )}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-white/10">
        {isPremiumActive && (
          <a
            href={`https://wa.me/${settings.whatsapp_primary || "94774337016"}?text=${encodeURIComponent(
              `Priority Support Request from ${profile.email}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 py-2.5 text-xs font-semibold text-emerald-300 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Priority WhatsApp Desk
          </a>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 py-2.5 text-xs font-medium text-zinc-300 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 xl:w-72 shrink-0 border-r border-white/[0.08] bg-[#070709]/90 backdrop-blur-xl sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <aside className="relative z-10 w-72 bg-[#070709] border-r border-white/10 h-full">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 p-1.5 text-zinc-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-white/[0.08] bg-[#060608]/80 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
              BlazeX Member Terminal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/inbox"
              className="relative rounded-xl p-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300"
              aria-label="Inbox"
            >
              <Inbox className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-blaze-600 font-mono text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            {!isPremiumActive && (
              <Link
                href="/dashboard/upgrade"
                className="rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-3.5 py-2 text-xs font-semibold text-white shadow-blaze-sm"
              >
                Go Premium
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {showRenewalBanner && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm text-amber-200">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                <span>
                  Your Premium access expires in{" "}
                  <strong>{daysLeft} day(s)</strong>. Renew now to avoid
                  interruption to Safe A+ alerts and the Android scanner.
                </span>
              </div>
              <Link
                href="/dashboard/upgrade"
                className="rounded-xl bg-amber-500 text-black px-4 py-2 text-xs font-bold shrink-0 text-center"
              >
                Renew Now
              </Link>
            </div>
          )}

          {pinnedBanner && (
            <div className="glass-card-red rounded-2xl p-4 border border-blaze-500/35 flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest text-blaze-400">
                  ADMIN BROADCAST
                </span>
                <h4 className="font-display text-sm font-bold text-white mt-0.5">
                  {pinnedBanner.title}
                </h4>
                <p className="text-xs text-zinc-300 mt-1">{pinnedBanner.body}</p>
              </div>
              <Link
                href="/dashboard/inbox"
                className="text-xs font-mono text-blaze-400 hover:underline shrink-0"
              >
                Open Inbox →
              </Link>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
