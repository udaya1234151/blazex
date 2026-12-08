"use client";

import React, { useState } from "react";
import { Trash2, UserCheck, UserPlus } from "lucide-react";
import type { StaffMember, StaffPermissions, StaffRole } from "@/types/database";
import { useToast } from "@/components/providers/ToastProvider";

const ROLE_PRESETS: Record<StaffRole, StaffPermissions> = {
  super_admin: {
    dashboard: true,
    users: true,
    signals: true,
    announcements: true,
    releases: true,
    packages: true,
    payments: true,
    content: true,
    support: true,
    team: true,
    security: true,
    settings: true,
  },
  editor: {
    dashboard: true,
    users: false,
    signals: true,
    announcements: true,
    releases: false,
    packages: false,
    payments: false,
    content: true,
    support: false,
    team: false,
    security: false,
    settings: false,
  },
  support: {
    dashboard: true,
    users: true,
    signals: false,
    announcements: true,
    releases: false,
    packages: false,
    payments: true,
    content: false,
    support: true,
    team: false,
    security: false,
    settings: false,
  },
};

export function AdminTeamClient({
  initialStaff,
}: {
  initialStaff: StaffMember[];
}) {
  const { toast } = useToast();
  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("editor");
  const [perms, setPerms] = useState<StaffPermissions>(ROLE_PRESETS.editor);

  const inviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, staffRole: role, permissions: perms }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: json.error || "Failed to add staff" });
      return;
    }
    toast({ type: "success", title: "Staff member assigned" });
    window.location.reload();
  };

  const togglePerm = async (
    member: StaffMember,
    key: keyof StaffPermissions
  ) => {
    const updated = {
      ...member.permissions,
      [key]: !member.permissions[key],
    };
    await fetch("/api/admin/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: member.id,
        staffRole: member.staff_role,
        permissions: updated,
        active: member.active,
      }),
    });
    setStaff((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, permissions: updated } : m))
    );
    toast({ type: "success", title: "Permission updated" });
  };

  const removeStaff = async (member: StaffMember) => {
    await fetch(
      `/api/admin/team?id=${member.id}&userId=${member.user_id}`,
      { method: "DELETE" }
    );
    setStaff((prev) => prev.filter((m) => m.id !== member.id));
    toast({ type: "info", title: "Staff access revoked" });
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          RBAC & PERMISSIONS
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Admin Team & Permissions
        </h1>
      </div>

      <form
        onSubmit={inviteStaff}
        className="glass-card rounded-2xl p-6 border border-white/10 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-blaze-400" />
          <h2 className="font-display text-base font-bold text-white">
            Assign Staff Role to Existing User
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            type="email"
            placeholder="Registered User Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-xs text-white"
          />
          <select
            value={role}
            onChange={(e) => {
              const r = e.target.value as StaffRole;
              setRole(r);
              setPerms(ROLE_PRESETS[r]);
            }}
            className="rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-xs text-white"
          >
            <option value="super_admin">Super Admin (Full Access)</option>
            <option value="editor">Editor (Signals + Content)</option>
            <option value="support">Support (Users + Messages)</option>
          </select>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-2 text-xs font-semibold text-white"
          >
            Grant Staff Access
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {(Object.keys(perms) as Array<keyof StaffPermissions>).map((k) => (
            <label
              key={k}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] text-zinc-300 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={perms[k]}
                onChange={() => setPerms({ ...perms, [k]: !perms[k] })}
                className="accent-blaze-600"
              />
              {k}
            </label>
          ))}
        </div>
      </form>

      <div className="space-y-4">
        {staff.map((m) => (
          <div
            key={m.id}
            className="glass-card rounded-2xl p-5 border border-white/10 space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-4 w-4 text-blaze-400" />
                <div>
                  <p className="font-semibold text-white text-sm">
                    {m.user?.full_name || m.user?.email || m.user_id}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-400">
                    {m.user?.email} · {m.staff_role.toUpperCase()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => removeStaff(m)}
                className="inline-flex items-center gap-1 rounded-lg bg-blaze-600/15 border border-blaze-500/30 px-3 py-1.5 text-xs text-blaze-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(m.permissions) as Array<keyof StaffPermissions>).map(
                (key) => (
                  <button
                    key={key}
                    onClick={() => togglePerm(m, key)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] border transition ${
                      m.permissions[key]
                        ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300"
                        : "bg-white/5 border-white/10 text-zinc-500"
                    }`}
                  >
                    {key}
                  </button>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
