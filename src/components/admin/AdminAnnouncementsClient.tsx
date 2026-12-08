"use client";

import React, { useState } from "react";
import { Bell, RotateCcw, Send } from "lucide-react";
import type { Announcement, UserProfile } from "@/types/database";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminAnnouncementsClient({
  initialAnnouncements,
  readStats,
  users,
}: {
  initialAnnouncements: Announcement[];
  readStats: Record<string, { total: number; read: number }>;
  users: Array<Pick<UserProfile, "id" | "email" | "full_name">>;
}) {
  const { toast } = useToast();
  const [list, setList] = useState<Announcement[]>(initialAnnouncements);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    title: "",
    body: "",
    imageUrl: "",
    buttonLabel: "",
    buttonUrl: "",
    includeAppLink: false,
    audienceType: "all_premium",
    selectedUserIds: [] as string[],
    planFilter: "1 Month Pro",
    deliveryInApp: true,
    deliveryEmail: false,
    pinnedBanner: false,
    status: "published" as "published" | "draft" | "scheduled",
    scheduledFor: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          audienceFilter: {
            userIds: form.selectedUserIds,
            plan: form.planFilter,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setList((prev) => [json.announcement, ...prev]);
      toast({ type: "success", title: "Announcement processed" });
      setForm({
        ...form,
        title: "",
        body: "",
        imageUrl: "",
        buttonLabel: "",
        buttonUrl: "",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Broadcast failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSending(false);
    }
  };

  const recall = async (id: string) => {
    await fetch("/api/admin/announcements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "recall" }),
    });
    setList((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "recalled" } : a))
    );
    toast({ type: "info", title: "Announcement recalled from member inboxes" });
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          BROADCAST & INBOX ENGINE
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Announcements & Messaging
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-6 glass-card rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <input
            required
            placeholder="Announcement Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white"
          />

          <RichTextEditor
            value={form.body}
            onChange={(body) => setForm({ ...form, body })}
            placeholder="Message content..."
          />

          <ImageUploader
            value={form.imageUrl}
            onChange={(imageUrl) => setForm({ ...form, imageUrl })}
            folder="announcements"
            label="Attachment Image (Optional)"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="CTA Button Label (Optional)"
              value={form.buttonLabel}
              onChange={(e) => setForm({ ...form, buttonLabel: e.target.value })}
              className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="CTA Button URL (Optional)"
              value={form.buttonUrl}
              onChange={(e) => setForm({ ...form, buttonUrl: e.target.value })}
              className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Audience</label>
              <select
                value={form.audienceType}
                onChange={(e) =>
                  setForm({ ...form, audienceType: e.target.value })
                }
                className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="all_premium">All Premium Members</option>
                <option value="all_free">All Free Users</option>
                <option value="everyone">Everyone</option>
                <option value="plan">Specific Plan</option>
                <option value="selected_users">Selected Users</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Publish Mode
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "published" | "draft" | "scheduled",
                  })
                }
                className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="published">Send Immediately</option>
                <option value="scheduled">Schedule for Later</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>
          </div>

          {form.audienceType === "selected_users" && (
            <select
              multiple
              value={form.selectedUserIds}
              onChange={(e) =>
                setForm({
                  ...form,
                  selectedUserIds: Array.from(e.target.selectedOptions).map(
                    (o) => o.value
                  ),
                })
              }
              className="w-full h-28 rounded-xl bg-black/60 border border-white/10 p-2 text-xs text-white"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email} ({u.full_name || "Member"})
                </option>
              ))}
            </select>
          )}

          {form.status === "scheduled" && (
            <input
              type="datetime-local"
              value={form.scheduledFor}
              onChange={(e) =>
                setForm({ ...form, scheduledFor: e.target.value })
              }
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
            />
          )}

          <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.deliveryInApp}
                onChange={(e) =>
                  setForm({ ...form, deliveryInApp: e.target.checked })
                }
                className="accent-blaze-600"
              />
              In-App Inbox
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.deliveryEmail}
                onChange={(e) =>
                  setForm({ ...form, deliveryEmail: e.target.checked })
                }
                className="accent-blaze-600"
              />
              Email (Resend)
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.pinnedBanner}
                onChange={(e) =>
                  setForm({ ...form, pinnedBanner: e.target.checked })
                }
                className="accent-blaze-600"
              />
              Pinned Dashboard Banner
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.includeAppLink}
                onChange={(e) =>
                  setForm({ ...form, includeAppLink: e.target.checked })
                }
                className="accent-blaze-600"
              />
              Include Android APK Link
            </label>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white"
          >
            <Send className="h-4 w-4" />
            {sending ? "Dispatching..." : "Dispatch Announcement"}
          </button>
        </form>

        <div className="xl:col-span-6 space-y-3">
          <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
            Broadcast History & Read Analytics
          </h3>
          {list.map((ann) => {
            const stats = readStats[ann.id] || { total: 0, read: 0 };
            return (
              <div
                key={ann.id}
                className="glass-card rounded-2xl p-5 border border-white/10 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-blaze-400" />
                      <h4 className="font-display font-bold text-white">
                        {ann.title}
                      </h4>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                      {ann.body}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                    {ann.status}
                  </span>
                </div>
                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-mono">
                    Audience: {ann.audience_type} · Read {stats.read}/{stats.total}
                  </span>
                  {ann.status === "published" && (
                    <button
                      onClick={() => recall(ann.id)}
                      className="inline-flex items-center gap-1 text-blaze-400 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Recall
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
