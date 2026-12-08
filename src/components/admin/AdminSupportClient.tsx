"use client";

import React, { useState } from "react";
import { Mail, MessageCircle } from "lucide-react";
import type { SupportTicket } from "@/types/database";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminSupportClient({
  initialTickets,
}: {
  initialTickets: SupportTicket[];
}) {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);
  const [filter, setFilter] = useState<"all" | "new" | "open" | "resolved">("all");

  const updateTicket = async (
    id: string,
    patch: { status?: SupportTicket["status"]; internalNotes?: string }
  ) => {
    const res = await fetch("/api/admin/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (!res.ok) {
      toast({ type: "error", title: "Update failed" });
      return;
    }
    setTickets((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: patch.status ?? t.status,
              internal_notes: patch.internalNotes ?? t.internal_notes,
            }
          : t
      )
    );
    toast({ type: "success", title: "Ticket updated" });
  };

  const visible =
    filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            MEMBER INQUIRIES
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Support & Requests Inbox
          </h1>
        </div>
        <div className="flex gap-2">
          {(["all", "new", "open", "resolved"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`rounded-xl px-3.5 py-1.5 font-mono text-xs uppercase border ${
                filter === s
                  ? "bg-blaze-600 text-white border-blaze-500"
                  : "bg-white/5 text-zinc-400 border-white/10"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {visible.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-zinc-400">
            No support tickets in this queue.
          </div>
        ) : (
          visible.map((t) => (
            <div
              key={t.id}
              className="glass-card rounded-2xl p-5 border border-white/10 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-white">
                    {t.subject}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {t.name} · {t.email} {t.phone && `· ${t.phone}`}
                  </p>
                </div>
                <select
                  value={t.status}
                  onChange={(e) =>
                    updateTicket(t.id, {
                      status: e.target.value as SupportTicket["status"],
                    })
                  }
                  className="rounded-lg bg-black border border-white/15 px-3 py-1.5 font-mono text-xs text-white"
                >
                  <option value="new">New</option>
                  <option value="open">Open</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <p className="text-sm text-zinc-300 bg-black/40 rounded-xl p-3.5 border border-white/[0.06]">
                {t.message}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <input
                  defaultValue={t.internal_notes}
                  onBlur={(e) =>
                    updateTicket(t.id, { internalNotes: e.target.value })
                  }
                  placeholder="Add internal desk notes..."
                  className="flex-1 rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
                />
                <div className="flex items-center gap-2 shrink-0">
                  {t.phone && (
                    <a
                      href={`https://wa.me/${t.phone.replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs font-semibold text-emerald-300"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Reply
                    </a>
                  )}
                  <a
                    href={`mailto:${t.email}?subject=Re: ${encodeURIComponent(t.subject)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </a>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
