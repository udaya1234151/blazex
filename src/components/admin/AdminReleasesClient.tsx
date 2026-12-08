"use client";

import React, { useState } from "react";
import { CheckCircle2, Download, Plus, RotateCcw, Smartphone } from "lucide-react";
import type { AppRelease } from "@/types/database";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminReleasesClient({
  initialReleases,
  downloadHistory,
}: {
  initialReleases: AppRelease[];
  downloadHistory: Array<{
    id: string;
    release_id: string;
    user_id: string;
    downloaded_at: string;
  }>;
}) {
  const { toast } = useToast();
  const [releases, setReleases] = useState<AppRelease[]>(initialReleases);
  const [form, setForm] = useState({
    version: "v2.4.1",
    platform: "Android APK",
    downloadUrl: "",
    changelog: "",
    isMandatory: false,
    visibility: "premium_only" as "premium_only" | "admin_only",
    autoSendOnUpgrade: true,
  });

  const createRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/releases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: json.error || "Failed" });
      return;
    }
    setReleases((prev) => [json.release, ...prev]);
    toast({ type: "success", title: `Release ${form.version} published` });
    setForm({ ...form, downloadUrl: "", changelog: "" });
  };

  const toggleField = async (id: string, patch: Partial<AppRelease>) => {
    await fetch("/api/admin/releases", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    setReleases((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
    toast({ type: "success", title: "Release updated" });
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          MOBILE DISTRIBUTION
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          App Release Manager
        </h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={createRelease}
          className="xl:col-span-5 glass-card rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">
            Publish New APK / Store Release
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Version</label>
              <input
                required
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Platform</label>
              <select
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="Android APK">Android APK</option>
                <option value="Google Play Store">Google Play Store</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              APK / Play Store URL *
            </label>
            <input
              required
              type="url"
              value={form.downloadUrl}
              onChange={(e) =>
                setForm({ ...form, downloadUrl: e.target.value })
              }
              placeholder="https://..."
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Changelog</label>
            <textarea
              required
              rows={4}
              value={form.changelog}
              onChange={(e) => setForm({ ...form, changelog: e.target.value })}
              placeholder="• Quantum scanner latency improved&#10;• Safe A+ notification fix"
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="space-y-2 text-xs text-zinc-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isMandatory}
                onChange={(e) =>
                  setForm({ ...form, isMandatory: e.target.checked })
                }
                className="accent-blaze-600"
              />
              Mandatory Update Flag
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.autoSendOnUpgrade}
                onChange={(e) =>
                  setForm({ ...form, autoSendOnUpgrade: e.target.checked })
                }
                className="accent-blaze-600"
              />
              Auto-send link to new Premium members
            </label>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Publish Release
          </button>
        </form>

        <div className="xl:col-span-7 space-y-4">
          {releases.map((rel) => {
            const perUserLogs = downloadHistory.filter(
              (d) => d.release_id === rel.id
            );
            return (
              <div
                key={rel.id}
                className={`rounded-2xl p-5 border ${
                  rel.is_active
                    ? "glass-card-red border-blaze-500/40"
                    : "glass-card border-white/10 opacity-75"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-4 w-4 text-blaze-400" />
                    <span className="font-mono font-bold text-white">
                      {rel.version}
                    </span>
                    <span className="text-xs text-zinc-400">{rel.platform}</span>
                    {rel.is_mandatory && (
                      <span className="rounded px-2 py-0.5 bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                        MANDATORY
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400">
                      <Download className="h-3.5 w-3.5" />
                      {rel.download_count} ({perUserLogs.length} logged)
                    </span>
                    <button
                      onClick={() =>
                        toggleField(rel.id, { is_active: !rel.is_active })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {rel.is_active ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          Active
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Rollback / Activate
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-zinc-300 whitespace-pre-line">
                  {rel.changelog}
                </p>
                <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
                  <span className="truncate max-w-sm">{rel.download_url}</span>
                  <button
                    onClick={() =>
                      toggleField(rel.id, {
                        auto_send_on_upgrade: !rel.auto_send_on_upgrade,
                      })
                    }
                    className="text-blaze-400 hover:underline"
                  >
                    Auto-send: {rel.auto_send_on_upgrade ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
