"use client";

import React, { useEffect, useState } from "react";
import { CheckCheck, Download, ExternalLink, Inbox as InboxIcon } from "lucide-react";
import type { InboxMessage } from "@/types/database";
import { useToast } from "@/components/providers/ToastProvider";

export default function InboxPage() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/inbox");
      if (res.ok) {
        const json = await res.json();
        setMessages((json.messages as InboxMessage[]) || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    await fetch("/api/dashboard/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, is_read: true } : m))
    );
  };

  const markAllRead = async () => {
    await fetch("/api/dashboard/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setMessages((prev) => prev.map((m) => ({ ...m, is_read: true })));
    toast({ type: "success", title: "All messages marked as read" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            TERMINAL COMMS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Member Inbox
          </h1>
        </div>
        {messages.some((m) => !m.is_read) && (
          <button
            onClick={markAllRead}
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-semibold text-white"
          >
            <CheckCheck className="h-4 w-4 text-emerald-400" />
            Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : messages.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center border border-white/10">
          <InboxIcon className="h-8 w-8 text-zinc-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-white">Inbox is empty</p>
          <p className="text-xs text-zinc-500 mt-1">
            Direct announcements, upgrade confirmations, and APK alerts appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              onClick={() => !msg.is_read && markRead(msg.id)}
              className={`rounded-2xl p-5 border transition cursor-pointer ${
                msg.is_read
                  ? "glass-card border-white/10 opacity-85"
                  : "glass-card-red border-blaze-500/45 shadow-blaze-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {!msg.is_read && (
                    <span className="h-2 w-2 rounded-full bg-blaze-500 shrink-0" />
                  )}
                  <h3 className="font-display text-base font-bold text-white">
                    {msg.title}
                  </h3>
                </div>
                <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                  {new Date(msg.created_at).toLocaleString()}
                </span>
              </div>

              <p className="mt-2.5 text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
                {msg.body}
              </p>

              {msg.image_url && (
                <div className="mt-4 rounded-xl overflow-hidden border border-white/10 max-h-60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={msg.image_url}
                    alt={msg.title}
                    className="w-full max-h-60 object-cover"
                  />
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-3">
                {msg.app_download_url && (
                  <a
                    href={msg.app_download_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Android APK
                  </a>
                )}
                {msg.button_url && (
                  <a
                    href={msg.button_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {msg.button_label || "Open Link"}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
