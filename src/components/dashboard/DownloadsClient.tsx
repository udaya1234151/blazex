"use client";

import React, { useState } from "react";
import { AlertCircle, Download, Smartphone, CheckCircle2 } from "lucide-react";
import type { AppRelease } from "@/types/database";
import { useToast } from "@/components/providers/ToastProvider";

export function DownloadsClient({ releases }: { releases: AppRelease[] }) {
  const { toast } = useToast();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const triggerDownload = async (rel: AppRelease) => {
    setDownloadingId(rel.id);
    try {
      const res = await fetch("/api/dashboard/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ releaseId: rel.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Download failed");
      window.open(json.downloadUrl, "_blank", "noopener,noreferrer");
      toast({
        type: "success",
        title: `Downloading BlazeX ${rel.version}`,
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Download error",
        description: err instanceof Error ? err.message : "Try again",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  const latest = releases[0];

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          MOBILE SCANNER RELEASE HUB
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          BlazeX Android App
        </h1>
      </div>

      {latest ? (
        <div className="glass-card-red rounded-2xl p-6 sm:p-8 border border-blaze-500/45 shadow-blaze-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blaze-600 px-3 py-1 font-mono text-xs font-bold text-white">
                  <Smartphone className="h-3.5 w-3.5" />
                  LATEST {latest.version}
                </span>
                <span className="font-mono text-xs text-zinc-300">
                  {latest.platform}
                </span>
                {latest.is_mandatory && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/40 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                    <AlertCircle className="h-3 w-3" />
                    Mandatory Update
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                BlazeX Quantum Scanner Terminal
              </h2>
              <p className="text-xs font-mono text-zinc-400">
                Released {new Date(latest.release_date).toLocaleDateString()} ·{" "}
                {latest.download_count} verified downloads
              </p>
            </div>

            <button
              onClick={() => triggerDownload(latest)}
              disabled={downloadingId === latest.id}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-6 py-3.5 text-sm font-semibold text-white shadow-blaze-md hover:shadow-blaze-lg transition shrink-0 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingId === latest.id
                ? "Preparing Secure Link..."
                : `Download ${latest.version}`}
            </button>
          </div>

          <div className="mt-6 rounded-xl bg-black/60 border border-white/10 p-4">
            <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-400 mb-2">
              Changelog
            </h3>
            <p className="text-sm text-zinc-200 whitespace-pre-line leading-relaxed">
              {latest.changelog}
            </p>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-zinc-400">
          No active Android releases published yet.
        </div>
      )}

      {releases.length > 1 && (
        <div className="glass-card rounded-2xl p-6 border border-white/10">
          <h3 className="font-display text-lg font-bold text-white mb-4">
            Version History
          </h3>
          <div className="space-y-4 divide-y divide-white/[0.07]">
            {releases.slice(1).map((rel) => (
              <div
                key={rel.id}
                className="pt-4 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="font-mono font-bold text-white">
                      {rel.version}
                    </span>
                    <span className="text-xs text-zinc-500">
                      {new Date(rel.release_date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400 whitespace-pre-line">
                    {rel.changelog}
                  </p>
                </div>
                <button
                  onClick={() => triggerDownload(rel)}
                  className="rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 text-xs font-semibold text-white shrink-0"
                >
                  Download
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
