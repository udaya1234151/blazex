"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Crown,
  KeyRound,
  LogOut,
  Mail,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { Payment, SessionRecord, UserProfile } from "@/types/database";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/providers/ToastProvider";
import { formatLKR, getDaysRemaining } from "@/lib/utils";

type FilterPreset =
  | "all"
  | "free"
  | "premium"
  | "expiring_week"
  | "lifetime"
  | "suspended"
  | "deleted";

export function AdminUsersClient({
  initialUsers,
  payments,
  sessions,
}: {
  initialUsers: UserProfile[];
  payments: Payment[];
  sessions: SessionRecord[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [preset, setPreset] = useState<FilterPreset>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeUser, setActiveUser] = useState<UserProfile | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [extendDays, setExtendDays] = useState(7);
  const [createOpen, setCreateOpen] = useState(false);
  const [bulkMsgOpen, setBulkMsgOpen] = useState(false);
  const [bulkMsg, setBulkMsg] = useState({ title: "", message: "" });
  const [newUser, setNewUser] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    plan: "free",
    durationDays: 30,
    isLifetime: false,
  });
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const filteredUsers = useMemo(() => {
    const now = Date.now();
    const week = now + 7 * 86_400_000;
    return users.filter((u) => {
      if (preset === "all") return u.status !== "deleted";
      if (preset === "free") return u.role === "free" && u.status === "active";
      if (preset === "premium") return u.role === "premium" && u.status === "active";
      if (preset === "lifetime") return u.is_lifetime;
      if (preset === "suspended")
        return u.status === "suspended" || u.status === "banned";
      if (preset === "deleted") return u.status === "deleted";
      if (preset === "expiring_week") {
        return (
          u.role === "premium" &&
          !u.is_lifetime &&
          u.expiry_date &&
          new Date(u.expiry_date).getTime() > now &&
          new Date(u.expiry_date).getTime() <= week
        );
      }
      return true;
    });
  }, [users, preset]);

  const runUserAction = async (payload: Record<string, unknown>, successMsg: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");
      toast({ type: "success", title: successMsg });
      router.refresh();
      // Optimistically refresh page state
      window.location.reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Operation failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setBusy(false);
    }
  };

  const createManualUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create user");
      toast({ type: "success", title: "User account created" });
      setCreateOpen(false);
      window.location.reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Create failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setBusy(false);
    }
  };

  const columns: ColumnDef<UserProfile>[] = [
    {
      key: "name",
      header: "Member",
      sortable: true,
      sortValue: (r) => r.full_name || r.email,
      exportValue: (r) => `${r.full_name} <${r.email}>`,
      render: (r) => (
        <button
          onClick={() => {
            setActiveUser(r);
            setNotesDraft(r.internal_notes || "");
          }}
          className="text-left group"
        >
          <p className="font-semibold text-white group-hover:text-blaze-400 transition">
            {r.full_name || "Unnamed Trader"}
          </p>
          <p className="text-xs text-zinc-400">{r.email}</p>
        </button>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      exportValue: (r) => r.phone || "",
      render: (r) => (
        <span className="font-mono text-xs text-zinc-300">
          {r.phone || "—"}
        </span>
      ),
    },
    {
      key: "role",
      header: "Role / Plan",
      sortable: true,
      sortValue: (r) => r.role,
      exportValue: (r) => `${r.role} (${r.plan})`,
      render: (r) => (
        <div className="flex flex-col gap-0.5">
          <span
            className={`inline-flex w-fit items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
              r.role === "admin"
                ? "bg-blaze-600 text-white"
                : r.role === "premium"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "bg-white/10 text-zinc-300"
            }`}
          >
            {r.role}
          </span>
          <span className="text-[11px] text-zinc-400">
            {r.is_lifetime ? "Lifetime VIP" : r.plan}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (r) => r.status,
      exportValue: (r) => r.status,
      render: (r) => (
        <span
          className={`font-mono text-[11px] px-2 py-0.5 rounded-full border ${
            r.status === "active"
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : "bg-blaze-600/20 text-blaze-400 border-blaze-500/40"
          }`}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: "expiry",
      header: "Expiry",
      sortable: true,
      sortValue: (r) => r.expiry_date || (r.is_lifetime ? "9999" : ""),
      exportValue: (r) =>
        r.is_lifetime ? "Lifetime" : r.expiry_date || "None",
      render: (r) => {
        if (r.is_lifetime) {
          return <span className="font-mono text-xs text-emerald-400">Lifetime</span>;
        }
        if (!r.expiry_date) return <span className="text-xs text-zinc-500">—</span>;
        const d = getDaysRemaining(r.expiry_date, false);
        return (
          <span className="font-mono text-xs text-zinc-300">
            {new Date(r.expiry_date).toLocaleDateString()} ({d}d)
          </span>
        );
      },
    },
    {
      key: "joined",
      header: "Joined / Last Login",
      sortable: true,
      sortValue: (r) => r.created_at,
      exportValue: (r) => r.created_at,
      render: (r) => (
        <div className="font-mono text-[11px] text-zinc-400">
          <div>In: {new Date(r.created_at).toLocaleDateString()}</div>
          <div>
            Last:{" "}
            {r.last_login_at
              ? new Date(r.last_login_at).toLocaleDateString()
              : "Never"}
          </div>
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (r) => (
        <button
          onClick={() => {
            setActiveUser(r);
            setNotesDraft(r.internal_notes || "");
          }}
          className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-medium text-white"
        >
          Manage
        </button>
      ),
    },
  ];

  const userPayments = activeUser
    ? payments.filter(
        (p) =>
          p.user_id === activeUser.id ||
          p.user_email.toLowerCase() === activeUser.email.toLowerCase()
      )
    : [];

  const userSessions = activeUser
    ? sessions.filter((s) => s.user_id === activeUser.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            MEMBER DIRECTORY
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            User Management
          </h1>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2.5 text-xs font-semibold text-white shadow-blaze-sm"
        >
          <UserPlus className="h-4 w-4" />
          Add User Manually
        </button>
      </div>

      {/* Saved Filters */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "All Active"],
            ["free", "Free Tier"],
            ["premium", "Premium"],
            ["expiring_week", "Expiring This Week"],
            ["lifetime", "Lifetime VIP"],
            ["suspended", "Suspended / Banned"],
            ["deleted", "Soft Deleted"],
          ] as Array<[FilterPreset, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setPreset(key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium border transition ${
              preset === key
                ? "bg-blaze-600 text-white border-blaze-500"
                : "bg-white/5 text-zinc-400 border-white/10 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredUsers}
        columns={columns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search by name, email, phone, or plan..."
        searchKeys={(r) => `${r.full_name} ${r.email} ${r.phone} ${r.plan}`}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        csvFilename="blazex-users.csv"
        bulkActions={
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                runUserAction(
                  {
                    action: "bulk_upgrade",
                    userIds: selectedIds,
                    planName: "1 Month Pro",
                    durationDays: 30,
                  },
                  `Upgraded ${selectedIds.length} user(s) to 1 Month Pro`
                )
              }
              className="rounded-xl bg-blaze-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Bulk Upgrade (30d)
            </button>
            <button
              onClick={() => setBulkMsgOpen(true)}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Bulk Message ({selectedIds.length})
            </button>
          </div>
        }
      />

      {/* User Detail & Actions Drawer */}
      <Drawer
        open={Boolean(activeUser)}
        onClose={() => setActiveUser(null)}
        title={activeUser?.full_name || activeUser?.email || "Member Profile"}
        subtitle={activeUser?.email}
      >
        {activeUser && (
          <div className="space-y-6">
            {/* Membership Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
                <span className="text-[11px] text-zinc-500 uppercase">Role / Plan</span>
                <p className="font-mono text-sm font-bold text-white mt-1">
                  {activeUser.role.toUpperCase()} ·{" "}
                  {activeUser.is_lifetime ? "Lifetime" : activeUser.plan}
                </p>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
                <span className="text-[11px] text-zinc-500 uppercase">Device / IP</span>
                <p className="font-mono text-xs text-zinc-300 mt-1">
                  {activeUser.last_device || "—"} · {activeUser.last_ip || "—"}
                </p>
              </div>
            </div>

            {/* Upgrade Actions */}
            <div className="rounded-xl bg-black/50 border border-white/10 p-4 space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-wider text-blaze-400">
                Membership Upgrade & Expiry
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  disabled={busy}
                  onClick={() =>
                    runUserAction(
                      {
                        action: "upgrade",
                        userId: activeUser.id,
                        planName: "1 Month Pro",
                        durationDays: 30,
                        isLifetime: false,
                      },
                      "Upgraded to 1 Month Pro"
                    )
                  }
                  className="rounded-lg bg-white/10 hover:bg-blaze-600 px-3 py-2 text-xs font-semibold text-white transition"
                >
                  + 1 Month
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    runUserAction(
                      {
                        action: "upgrade",
                        userId: activeUser.id,
                        planName: "3 Months Elite",
                        durationDays: 90,
                        isLifetime: false,
                      },
                      "Upgraded to 3 Months Elite"
                    )
                  }
                  className="rounded-lg bg-white/10 hover:bg-blaze-600 px-3 py-2 text-xs font-semibold text-white transition"
                >
                  + 3 Months
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    runUserAction(
                      {
                        action: "upgrade",
                        userId: activeUser.id,
                        planName: "Lifetime VIP",
                        isLifetime: true,
                      },
                      "Upgraded to Lifetime VIP"
                    )
                  }
                  className="rounded-lg bg-gradient-to-r from-blaze-600 to-blaze-500 px-3 py-2 text-xs font-semibold text-white flex items-center justify-center gap-1"
                >
                  <Crown className="h-3.5 w-3.5" />
                  Lifetime
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    runUserAction(
                      { action: "downgrade", userId: activeUser.id },
                      "Downgraded to Free"
                    )
                  }
                  className="rounded-lg bg-white/5 hover:bg-white/10 px-3 py-2 text-xs text-zinc-300"
                >
                  Downgrade Free
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="number"
                  min={1}
                  value={extendDays}
                  onChange={(e) => setExtendDays(Number(e.target.value))}
                  className="w-24 rounded-lg bg-black border border-white/10 px-3 py-1.5 font-mono text-xs text-white"
                />
                <button
                  disabled={busy}
                  onClick={() =>
                    runUserAction(
                      {
                        action: "extend_days",
                        userId: activeUser.id,
                        days: extendDays,
                      },
                      `Extended expiry by ${extendDays} day(s)`
                    )
                  }
                  className="rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Extend Days
                </button>
              </div>
            </div>

            {/* Security & Account Actions */}
            <div className="rounded-xl bg-black/50 border border-white/10 p-4 space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                Account & Security Controls
              </h4>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    runUserAction(
                      { action: "reset_password", userId: activeUser.id },
                      "Password reset email triggered"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs text-zinc-200"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Reset Password
                </button>
                <button
                  onClick={() =>
                    runUserAction(
                      { action: "force_logout", userId: activeUser.id },
                      "All active sessions revoked"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs text-zinc-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Force Logout
                </button>
                {activeUser.status === "active" ? (
                  <button
                    onClick={() =>
                      setConfirmState({
                        open: true,
                        title: "Suspend / Ban User",
                        description: `Suspend ${activeUser.email}? They will lose immediate dashboard access.`,
                        onConfirm: async () => {
                          setConfirmState(null);
                          await runUserAction(
                            {
                              action: "status",
                              userId: activeUser.id,
                              status: "suspended",
                            },
                            "User suspended"
                          );
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 text-xs text-amber-300"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Suspend
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      runUserAction(
                        {
                          action: "status",
                          userId: activeUser.id,
                          status: "active",
                        },
                        "Account restored to active"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs text-emerald-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Unban / Restore
                  </button>
                )}

                {activeUser.status !== "deleted" && (
                  <button
                    onClick={() =>
                      setConfirmState({
                        open: true,
                        title: "Soft Delete User",
                        description: `Move ${activeUser.email} to deleted state? You can restore them anytime from the Soft Deleted filter.`,
                        onConfirm: async () => {
                          setConfirmState(null);
                          await runUserAction(
                            {
                              action: "status",
                              userId: activeUser.id,
                              status: "deleted",
                            },
                            "User soft-deleted"
                          );
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blaze-600/20 border border-blaze-500/40 px-3 py-1.5 text-xs text-blaze-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Soft Delete
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <span className="text-xs text-zinc-400">Change Role:</span>
                {(["free", "premium", "admin"] as const).map((roleOpt) => (
                  <button
                    key={roleOpt}
                    onClick={() =>
                      runUserAction(
                        {
                          action: "change_role",
                          userId: activeUser.id,
                          role: roleOpt,
                        },
                        `Role updated to ${roleOpt}`
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] uppercase border ${
                      activeUser.role === roleOpt
                        ? "bg-blaze-600 border-blaze-500 text-white"
                        : "bg-white/5 border-white/10 text-zinc-400"
                    }`}
                  >
                    {roleOpt}
                  </button>
                ))}
              </div>
            </div>

            {/* Internal Notes */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-400">
                Internal Admin Notes
              </label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full rounded-xl bg-black/60 border border-white/10 p-3 text-xs text-white"
              />
              <button
                onClick={() =>
                  runUserAction(
                    {
                      action: "update_notes",
                      userId: activeUser.id,
                      notes: notesDraft,
                    },
                    "Internal notes saved"
                  )
                }
                className="rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save Notes
              </button>
            </div>

            {/* Payment History */}
            <div>
              <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-2">
                Payment History ({userPayments.length})
              </h4>
              <div className="space-y-2">
                {userPayments.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl bg-white/[0.03] border border-white/10 px-3.5 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{p.package_name}</p>
                      <p className="text-zinc-500">
                        {p.method} · {new Date(p.paid_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">
                      {formatLKR(p.amount_lkr)}
                    </span>
                  </div>
                ))}
                {userPayments.length === 0 && (
                  <p className="text-xs text-zinc-500">No payments logged.</p>
                )}
              </div>
            </div>

            {/* Activity / Session Timeline */}
            <div>
              <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-2">
                Session Timeline ({userSessions.length})
              </h4>
              <div className="space-y-1.5">
                {userSessions.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg bg-black/40 border border-white/[0.06] px-3 py-2 flex items-center justify-between text-[11px]"
                  >
                    <span className="text-zinc-300">
                      {s.device_info} · {s.ip_address}
                    </span>
                    <span className="font-mono text-zinc-500">
                      {new Date(s.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Manual Create User Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
          <div
            onClick={() => setCreateOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={createManualUser}
            className="relative z-10 w-full max-w-md glass-card rounded-2xl p-6 border border-white/15 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-white">
              Create Member Account
            </h3>
            <input
              required
              placeholder="Full Name"
              value={newUser.fullName}
              onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <input
              required
              type="email"
              placeholder="Email Address"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <input
              placeholder="Phone / WhatsApp"
              value={newUser.phone}
              onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <input
              required
              type="password"
              placeholder="Initial Password (min 8 chars)"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <select
              value={newUser.plan}
              onChange={(e) => {
                const v = e.target.value;
                setNewUser({
                  ...newUser,
                  plan: v,
                  isLifetime: v === "Lifetime VIP",
                  durationDays: v === "3 Months Elite" ? 90 : 30,
                });
              }}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            >
              <option value="free">Free Tier</option>
              <option value="1 Month Pro">1 Month Pro (30 days)</option>
              <option value="3 Months Elite">3 Months Elite (90 days)</option>
              <option value="Lifetime VIP">Lifetime VIP</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl bg-white/5 px-4 py-2 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blaze-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Create User
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Message Modal */}
      {bulkMsgOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
          <div
            onClick={() => setBulkMsgOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runUserAction(
                {
                  action: "bulk_message",
                  userIds: selectedIds,
                  title: bulkMsg.title,
                  message: bulkMsg.message,
                },
                `Sent inbox message to ${selectedIds.length} member(s)`
              );
              setBulkMsgOpen(false);
            }}
            className="relative z-10 w-full max-w-md glass-card rounded-2xl p-6 border border-white/15 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-blaze-400" />
              <h3 className="font-display text-lg font-bold text-white">
                Message {selectedIds.length} Selected Members
              </h3>
            </div>
            <input
              required
              placeholder="Subject / Title"
              value={bulkMsg.title}
              onChange={(e) => setBulkMsg({ ...bulkMsg, title: e.target.value })}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <textarea
              required
              rows={4}
              placeholder="Write direct inbox notification..."
              value={bulkMsg.message}
              onChange={(e) => setBulkMsg({ ...bulkMsg, message: e.target.value })}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkMsgOpen(false)}
                className="rounded-xl bg-white/5 px-4 py-2 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blaze-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Send Now
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmState && (
        <ConfirmDialog
          open={confirmState.open}
          title={confirmState.title}
          description={confirmState.description}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}
