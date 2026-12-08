"use client";

import React, { useState } from "react";
import { Download, LogOut, ShieldAlert } from "lucide-react";
import type { AuditLog, SessionRecord } from "@/types/database";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminSecurityClient({
  auditLogs,
  sessions,
}: {
  auditLogs: AuditLog[];
  sessions: SessionRecord[];
}) {
  const { toast } = useToast();
  const [sessionRows, setSessionRows] = useState<SessionRecord[]>(sessions);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const revokeSession = async (s: SessionRecord) => {
    await fetch("/api/admin/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "revoke_session",
        sessionId: s.id,
        userId: s.user_id,
      }),
    });
    setSessionRows((prev) =>
      prev.map((row) => (row.id === s.id ? { ...row, revoked: true } : row))
    );
    toast({ type: "success", title: "Session revoked & user signed out" });
  };

  const logColumns: ColumnDef<AuditLog>[] = [
    {
      key: "action",
      header: "Action",
      sortable: true,
      sortValue: (l) => l.action,
      exportValue: (l) => l.action,
      render: (l) => (
        <span className="font-mono text-xs font-semibold text-blaze-400">
          {l.action}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      sortable: true,
      sortValue: (l) => l.actor_email,
      exportValue: (l) => l.actor_email,
      render: (l) => <span className="text-xs text-white">{l.actor_email}</span>,
    },
    {
      key: "entity",
      header: "Entity",
      exportValue: (l) => `${l.entity_type}:${l.entity_id}`,
      render: (l) => (
        <span className="font-mono text-xs text-zinc-400">
          {l.entity_type} · {l.entity_id?.slice(0, 8) || "—"}
        </span>
      ),
    },
    {
      key: "ip",
      header: "IP",
      exportValue: (l) => l.ip_address,
      render: (l) => (
        <span className="font-mono text-xs text-zinc-400">
          {l.ip_address || "—"}
        </span>
      ),
    },
    {
      key: "time",
      header: "Timestamp",
      sortable: true,
      sortValue: (l) => l.created_at,
      exportValue: (l) => l.created_at,
      render: (l) => (
        <span className="font-mono text-xs text-zinc-400">
          {new Date(l.created_at).toLocaleString()}
        </span>
      ),
    },
    {
      key: "diff",
      header: "Diff",
      render: (l) => (
        <button
          onClick={() => setSelectedLog(l)}
          className="rounded-lg bg-white/5 hover:bg-white/10 px-2.5 py-1 text-xs text-white"
        >
          Before/After
        </button>
      ),
    },
  ];

  const failedAttempts = sessionRows.filter((s) => s.is_failed_attempt);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            AUDIT & BACKUPS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Security & Logs
          </h1>
        </div>
        <a
          href="/api/admin/security"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2.5 text-xs font-semibold text-white shadow-blaze-sm"
        >
          <Download className="h-4 w-4" />
          Export Full JSON Backup
        </a>
      </div>

      {failedAttempts.length > 0 && (
        <div className="glass-card-red rounded-2xl p-4 border border-blaze-500/40 flex items-center gap-3 text-xs text-blaze-200">
          <ShieldAlert className="h-5 w-5 text-blaze-400 shrink-0" />
          <span>
            <strong>{failedAttempts.length}</strong> failed login attempt(s)
            recorded across user accounts. Review session IP logs below.
          </span>
        </div>
      )}

      <DataTable
        data={auditLogs}
        columns={logColumns}
        getRowId={(l) => l.id}
        searchPlaceholder="Search action, actor email, or entity..."
        searchKeys={(l) => `${l.action} ${l.actor_email} ${l.entity_type}`}
        csvFilename="blazex-audit-logs.csv"
      />

      {/* Active Sessions & Login History */}
      <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-3">
        <h2 className="font-display text-lg font-bold text-white">
          Login History & Active Sessions
        </h2>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {sessionRows.map((s) => (
            <div
              key={s.id}
              className="rounded-xl bg-black/50 border border-white/[0.06] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <span className="font-semibold text-white">{s.device_info}</span>
                <span className="ml-2 font-mono text-zinc-400">{s.ip_address}</span>
                <span className="ml-2 font-mono text-[11px] text-zinc-500">
                  User: {s.user_id.slice(0, 8)}
                </span>
                {s.is_failed_attempt && (
                  <span className="ml-2 rounded px-1.5 py-0.5 bg-blaze-600/20 text-blaze-400 font-mono text-[10px]">
                    FAILED LOGIN
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-zinc-500">
                  {new Date(s.created_at).toLocaleString()}
                </span>
                {!s.revoked && !s.is_failed_attempt ? (
                  <button
                    onClick={() => revokeSession(s)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/5 hover:bg-blaze-600/20 px-2.5 py-1 text-xs text-blaze-300"
                  >
                    <LogOut className="h-3 w-3" />
                    Remote Revoke
                  </button>
                ) : (
                  <span className="font-mono text-[10px] text-zinc-500 uppercase">
                    {s.revoked ? "Revoked" : ""}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Before / After Diff Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedLog(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-2xl glass-card rounded-2xl p-6 border border-white/15 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">
              Audit Diff: {selectedLog.action}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="font-mono text-zinc-400 mb-1">Before</p>
                <pre className="rounded-xl bg-black/70 border border-white/10 p-3 overflow-auto max-h-60 text-zinc-300">
                  {JSON.stringify(selectedLog.before_data, null, 2) || "null"}
                </pre>
              </div>
              <div>
                <p className="font-mono text-zinc-400 mb-1">After</p>
                <pre className="rounded-xl bg-black/70 border border-white/10 p-3 overflow-auto max-h-60 text-emerald-300">
                  {JSON.stringify(selectedLog.after_data, null, 2) || "null"}
                </pre>
              </div>
            </div>
            <button
              onClick={() => setSelectedLog(null)}
              className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
