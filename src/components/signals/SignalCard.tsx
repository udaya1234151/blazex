"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Cpu,
  Flame,
  Lock,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Clock,
  Pin,
  XCircle,
} from "lucide-react";
import type { Signal } from "@/types/database";
import { cn, formatPrice } from "@/lib/utils";
import { useToast } from "@/components/providers/ToastProvider";

const STATUS_BADGE: Record<Signal["status"], { label: string; cls: string }> = {
  scheduled: {
    label: "SCHEDULED",
    cls: "bg-zinc-800 text-zinc-300 border-zinc-700",
  },
  active: {
    label: "ACTIVE",
    cls: "bg-sky-500/15 text-sky-400 border-sky-500/35",
  },
  tp1_hit: {
    label: "TP1 HIT",
    cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/35",
  },
  tp2_hit: {
    label: "TP2 HIT",
    cls: "bg-emerald-500/20 text-emerald-300 border-emerald-400/40",
  },
  tp3_hit: {
    label: "TP3 HIT",
    cls: "bg-emerald-500/25 text-emerald-300 border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.25)]",
  },
  sl_hit: {
    label: "SL HIT",
    cls: "bg-blaze-600/20 text-blaze-400 border-blaze-500/40",
  },
  cancelled: {
    label: "CANCELLED",
    cls: "bg-zinc-800 text-zinc-400 border-zinc-700",
  },
  expired: {
    label: "EXPIRED",
    cls: "bg-zinc-800 text-zinc-500 border-zinc-700",
  },
};

export function SignalCard({
  signal,
  blurred = false,
  lockTitle = "Signal Telemetry Locked",
  lockDescription = "Sign in to reveal today's Entry, TP1–TP3, SL, and Conviction Score.",
  lockCtaHref = "/login",
  lockCtaLabel = "Unlock Signal",
}: {
  signal: Signal;
  blurred?: boolean;
  lockTitle?: string;
  lockDescription?: string;
  lockCtaHref?: string;
  lockCtaLabel?: string;
}) {
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showConfirmations, setShowConfirmations] = useState(false);

  const copyValue = async (key: string, val: number) => {
    if (blurred) return;
    await navigator.clipboard.writeText(String(val));
    setCopiedKey(key);
    toast({ type: "success", title: `${key} copied: ${val}` });
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const isLong = signal.direction === "LONG";
  const statusMeta = STATUS_BADGE[signal.status] || STATUS_BADGE.active;
  const convictionPct = Math.min(
    100,
    Math.max(0, (signal.conviction_score / 20) * 100)
  );
  const hasMultiTp = (signal.tp2 ?? 0) > 0 || (signal.tp3 ?? 0) > 0;

  const priceLevels = [
    { key: "ENTRY", label: "Entry", value: signal.entry_price, accent: "text-white" },
    {
      key: "TP1",
      label: hasMultiTp ? "TP1" : "Take Profit",
      value: signal.tp1,
      accent: "text-emerald-400",
    },
    ...(signal.tp2 > 0
      ? [{ key: "TP2", label: "TP2", value: signal.tp2, accent: "text-emerald-400" }]
      : []),
    ...(signal.tp3 > 0
      ? [{ key: "TP3", label: "TP3", value: signal.tp3, accent: "text-emerald-300" }]
      : []),
    { key: "SL", label: "Stop Loss", value: signal.sl, accent: "text-blaze-400" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "relative rounded-2xl p-5 sm:p-6 overflow-hidden transition-all duration-300",
        signal.safe_a_plus
          ? "glass-card-red shadow-blaze-sm"
          : "glass-card hover:border-white/15"
      )}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "h-11 w-11 rounded-xl flex items-center justify-center border",
              isLong
                ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
                : "bg-blaze-600/20 border-blaze-500/40 text-blaze-400"
            )}
          >
            {isLong ? (
              <TrendingUp className="h-5 w-5" />
            ) : (
              <TrendingDown className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                {signal.pair}
              </h3>
              <span
                className={cn(
                  "font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border",
                  isLong
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-blaze-600/20 text-blaze-400 border-blaze-500/40"
                )}
              >
                {signal.direction}
              </span>
              {signal.safe_a_plus && (
                <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-blaze-600 to-blaze-500 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-blaze-sm">
                  <Flame className="h-3 w-3" />
                  SAFE A+
                </span>
              )}
              {signal.ai_generated && (
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 border border-sky-500/35 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-300">
                  <Cpu className="h-3 w-3" />
                  AI {signal.confirmations?.filter((c) => c.passed).length || 20}+ CONFIRMED
                </span>
              )}
              {signal.pinned && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                  <Pin className="h-3 w-3 text-blaze-400" />
                  PINNED
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-zinc-400">
              <span className="font-mono text-zinc-300">{signal.leverage}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(signal.published_at || signal.created_at).toLocaleString(
                  "en-US",
                  {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {signal.pnl_percent !== 0 && (
            <span
              className={cn(
                "font-mono text-xs font-bold px-2.5 py-1 rounded-lg border",
                signal.pnl_percent > 0
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : "bg-blaze-600/20 text-blaze-400 border-blaze-500/40"
              )}
            >
              {signal.pnl_percent > 0 ? "+" : ""}
              {signal.pnl_percent}%
            </span>
          )}
          <span
            className={cn(
              "font-mono text-[11px] font-semibold px-2.5 py-1 rounded-lg border",
              statusMeta.cls
            )}
          >
            {statusMeta.label}
          </span>
        </div>
      </div>

      {/* Conviction & Winrate Gauge */}
      <div className="mt-5 rounded-xl bg-black/45 border border-white/[0.07] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
          <span className="text-zinc-400 uppercase tracking-wider font-medium">
            Signal Win Rate & Conviction
          </span>
          <div className="flex items-center gap-2">
            {signal.win_rate !== undefined && signal.win_rate > 0 && (
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
                {blurred ? "••" : signal.win_rate}% Winrate
              </span>
            )}
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-200">
              Grade {signal.grade}
            </span>
            <span className="font-mono font-bold text-white">
              {blurred ? "••" : signal.conviction_score}/20
            </span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-zinc-900 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blaze-700 via-blaze-500 to-emerald-400 transition-all duration-700"
            style={{ width: `${blurred ? 75 : convictionPct}%` }}
          />
        </div>
      </div>

      {/* Price Grid (Blurred when guest/locked) */}
      <div className="relative mt-4">
        <div
          className={cn(
            "grid gap-2.5 transition-all",
            priceLevels.length === 3
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-5",
            blurred && "blur-md select-none pointer-events-none opacity-45"
          )}
        >
          {priceLevels.map((lvl, idx) => (
            <button
              key={lvl.key}
              type="button"
              onClick={() => copyValue(lvl.key, lvl.value)}
              className={cn(
                "group text-left rounded-xl bg-black/50 hover:bg-black/80 border border-white/[0.07] hover:border-blaze-500/40 p-3 transition",
                priceLevels.length % 2 === 1 &&
                  idx === priceLevels.length - 1 &&
                  "col-span-2 sm:col-span-1"
              )}
            >
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-zinc-500">
                <span>{lvl.label}</span>
                {copiedKey === lvl.key ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 text-zinc-400 transition" />
                )}
              </div>
              <div className={cn("mt-1 font-mono text-sm font-bold tabular-nums", lvl.accent)}>
                ${formatPrice(lvl.value)}
              </div>
            </button>
          ))}
        </div>

        {/* Chart & Notes */}
        <div
          className={cn(
            "mt-4 space-y-3",
            blurred && "blur-md select-none pointer-events-none opacity-40"
          )}
        >
          {signal.notes && (
            <div className="rounded-xl bg-white/[0.025] border border-white/[0.06] p-3.5 text-xs sm:text-sm text-zinc-300 leading-relaxed flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-blaze-400 shrink-0 mt-0.5" />
              <p>{signal.notes}</p>
            </div>
          )}
          {signal.confirmations && signal.confirmations.length > 0 && (
            <div className="rounded-xl bg-black/50 border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowConfirmations((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-mono text-zinc-200 hover:bg-white/[0.03] transition"
              >
                <span className="inline-flex items-center gap-2">
                  <Cpu className="h-3.5 w-3.5 text-sky-400" />
                  AI Confluence Matrix:{" "}
                  <strong className="text-emerald-400">
                    {signal.confirmations.filter((c) => c.passed).length}/
                    {signal.confirmations.length} Passed
                  </strong>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-zinc-400 transition-transform",
                    showConfirmations && "rotate-180"
                  )}
                />
              </button>
              {showConfirmations && (
                <div className="p-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto">
                  {signal.confirmations.map((c, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.02] px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {c.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                        )}
                        <span
                          className={cn(
                            "truncate",
                            c.passed ? "text-zinc-200" : "text-zinc-500"
                          )}
                        >
                          {c.name}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                        {c.timeframe} · {c.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {signal.chart_image_url && (
            <div className="rounded-xl overflow-hidden border border-white/10 bg-black/60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={signal.chart_image_url}
                alt={`${signal.pair} Technical Chart`}
                className="w-full max-h-64 object-cover"
              />
            </div>
          )}
        </div>

        {/* Blur Overlay for Guests */}
        {blurred && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-black/45 backdrop-blur-[2px] rounded-xl border border-blaze-500/25">
            <div className="h-11 w-11 rounded-xl bg-blaze-600/20 border border-blaze-500/40 flex items-center justify-center text-blaze-400 mb-3 shadow-blaze-sm">
              <Lock className="h-5 w-5" />
            </div>
            <h4 className="font-display text-base sm:text-lg font-bold text-white">
              {lockTitle}
            </h4>
            <p className="mt-1 text-xs sm:text-sm text-zinc-300 max-w-md">
              {lockDescription}
            </p>
            <Link
              href={lockCtaHref}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-blaze-md hover:shadow-blaze-lg transition"
            >
              {lockCtaLabel}
            </Link>
          </div>
        )}
      </div>
    </motion.div>
  );
}
