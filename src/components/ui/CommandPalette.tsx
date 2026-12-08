"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bell,
  CreditCard,
  Download,
  FileText,
  LifeBuoy,
  Package,
  Search,
  Settings,
  Shield,
  Users,
  UserCheck,
  LayoutDashboard,
} from "lucide-react";

const COMMANDS = [
  { label: "Admin Overview", href: "/admin", icon: LayoutDashboard, group: "Navigation" },
  { label: "User Management", href: "/admin/users", icon: Users, group: "Navigation" },
  { label: "Signals Manager", href: "/admin/signals", icon: Activity, group: "Navigation" },
  { label: "Announcements & Inbox", href: "/admin/announcements", icon: Bell, group: "Navigation" },
  { label: "Android App Releases", href: "/admin/releases", icon: Download, group: "Navigation" },
  { label: "Packages & Coupons", href: "/admin/packages", icon: Package, group: "Navigation" },
  { label: "Payments & Revenue", href: "/admin/payments", icon: CreditCard, group: "Navigation" },
  { label: "Site Content CMS", href: "/admin/content", icon: FileText, group: "Navigation" },
  { label: "Support & Requests", href: "/admin/support", icon: LifeBuoy, group: "Navigation" },
  { label: "Admin Team & Permissions", href: "/admin/team", icon: UserCheck, group: "Navigation" },
  { label: "Security & Audit Logs", href: "/admin/security", icon: Shield, group: "Navigation" },
  { label: "System Settings", href: "/admin/settings", icon: Settings, group: "Navigation" },
];

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const filtered = COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-start justify-center pt-20 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            className="relative z-10 w-full max-w-xl glass-card rounded-2xl border border-white/15 shadow-blaze-md overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="h-4 w-4 text-blaze-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to admin module, action, or setting..."
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                ESC
              </kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  No matching commands.
                </p>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.href}
                      onClick={() => {
                        router.push(item.href);
                        onOpenChange(false);
                        setQuery("");
                      }}
                      className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-300 hover:bg-blaze-600/15 hover:text-white transition"
                    >
                      <Icon className="h-4 w-4 text-blaze-400" />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
