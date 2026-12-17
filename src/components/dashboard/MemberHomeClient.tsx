"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Clock,
  Crown,
  Flame,
  Lock,
  Search,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import type { PackagePlan, Signal } from "@/types/database";
import { SignalCard } from "@/components/signals/SignalCard";
import { StatCard } from "@/components/ui/StatCard";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { getClientDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { formatLKR } from "@/lib/utils";

function NextSignalCountdown() {
  const [left, setLeft] = useState("--:--:--");

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const next = new Date(now);
      next.setHours(24, 0, 0, 0);
      const diff = Math.max(0, next.getTime() - now.getTime());
      const hrs = String(Math.floor(diff / 3_600_000)).padStart(2, "0");
      const mins = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(
        2,
        "0"
      );
      const secs = String(Math.floor((diff % 60_000) / 1000)).padStart(2, "0");
      setLeft(`${hrs}:${mins}:${secs}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 rounded-xl bg-black/60 border border-white/10 px-3.5 py-2 font-mono text-xs text-zinc-200">
      <Clock className="h-3.5 w-3.5 text-blaze-400" />
      <span>Next Free Drop:</span>
      <strong className="text-white tabular-nums">{left}</strong>
    </div>
  );
}

export function MemberHomeClient({
  isPremiumActive,
  initialSignals,
  packages,
}: {
  isPremiumActive: boolean;
  initialSignals: Signal[];
  packages: PackagePlan[];
}) {
  const [signals, setSignals] = useState<Signal[]>(initialSignals);
  const [pairFilter, setPairFilter] = useState("");
  const [dirFilter, setDirFilter] = useState<"ALL" | "LONG" | "SHORT">("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [safeOnly, setSafeOnly] = useState(false);

  // Real-time Firestore listener for Premium users
  useEffect(() => {
    if (!isPremiumActive || !isFirebaseConfigured()) return;
    const db = getClientDb();
    const q = query(
      collection(db, "signals"),
      where("archived", "==", false),
      orderBy("published_at", "desc"),
      limit(60)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nowIso = new Date().toISOString();
        const rows = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as Signal))
          .filter(
            (s) =>
              s.status !== "scheduled" &&
              (!s.published_at || s.published_at <= nowIso)
          )
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return (b.published_at || b.created_at).localeCompare(
              a.published_at || a.created_at
            );
          });
        setSignals(rows);
      },
      () => {
        // Fallback silently to SSR initialSignals if index or client auth token is refreshing
      }
    );

    return () => unsubscribe();
  }, [isPremiumActive]);

  const filteredSignals = useMemo(() => {
    return signals.filter((s) => {
      if (pairFilter && !s.pair.toLowerCase().includes(pairFilter.toLowerCase())) {
        return false;
      }
      if (dirFilter !== "ALL" && s.direction !== dirFilter) return false;
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (safeOnly && !s.safe_a_plus) return false;
      return true;
    });
  }, [signals, pairFilter, dirFilter, statusFilter, safeOnly]);

  const safeSignals = useMemo(
    () => signals.filter((s) => s.safe_a_plus),
    [signals]
  );

  const analytics = useMemo(() => {
    const closed = signals.filter((s) =>
      ["tp1_hit", "tp2_hit", "tp3_hit", "sl_hit"].includes(s.status)
    );
    const wins = closed.filter((s) => s.status !== "sl_hit");
    const withRates = signals.filter((s) => (s.win_rate ?? 0) > 0);
    const winRate = closed.length
      ? Math.round((wins.length / closed.length) * 100)
      : withRates.length
      ? Math.round(
          withRates.reduce((a, s) => a + Number(s.win_rate || 0), 0) /
            withRates.length
        )
      : 0;
    const totalPnl = signals.reduce((acc, s) => acc + Number(s.pnl_percent || 0), 0);
    const chartData = [...signals]
      .slice(0, 10)
      .reverse()
      .map((s, idx) => ({
        name: s.pair.replace("USDT", "") || `#${idx + 1}`,
        pnl: Number(s.pnl_percent || 0),
        score: s.conviction_score,
      }));
    return {
      total: signals.length,
      active: signals.filter((s) => s.status === "active").length,
      winRate,
      totalPnl,
      chartData,
    };
  }, [signals]);

  // FREE USER VIEW
  if (!isPremiumActive) {
    const todayFreeSignals = signals.slice(0, 2);

    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
              FREE DAILY TERMINAL · 2 SIGNALS / DAY
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Today&apos;s 2 Free Signals
            </h1>
          </div>
          <NextSignalCountdown />
        </div>

        {todayFreeSignals.length > 0 ? (
          <div className="space-y-4">
            {todayFreeSignals.map((sig) => (
              <SignalCard key={sig.id} signal={sig} />
            ))}
          </div>
        ) : (
          <div className="glass-card rounded-2xl p-8 text-center border border-white/10">
            <p className="text-base font-semibold text-white">
              Today&apos;s 2 free signals are being calibrated by our analysts.
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Check back shortly or browse the 7-day archive in Signal History.
            </p>
          </div>
        )}

        {/* Locked Premium Areas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="glass-card-red rounded-2xl p-6 border border-blaze-500/35 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-blaze-400">
                <Flame className="h-4 w-4" />
                SAFE A+ REAL-TIME STREAM
              </span>
              <Lock className="h-4 w-4 text-zinc-400" />
            </div>
            <div className="mt-4 space-y-2 blur-sm select-none pointer-events-none opacity-55">
              <div className="h-12 rounded-xl bg-black/60 border border-white/10" />
              <div className="h-12 rounded-xl bg-black/60 border border-white/10" />
            </div>
            <p className="mt-4 text-xs text-zinc-300">
              Unlock unlimited live Binance Futures setups and Safe A+ 20/20
              alerts.
            </p>
            <Link
              href="/dashboard/upgrade"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Unlock Premium Feed
            </Link>
          </div>

          <div className="glass-card rounded-2xl p-6 border border-white/10 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-white">
                <Smartphone className="h-4 w-4 text-blaze-400" />
                BLAZEX ANDROID APK
              </span>
              <Lock className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="mt-4 text-sm text-zinc-300">
              Direct APK downloads with the 14-module Quantum Scanner and 1-Hour
              background scan worker are restricted to active Premium members.
            </p>
            <Link
              href="/dashboard/upgrade"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white transition"
            >
              View Upgrade Packages
            </Link>
          </div>
        </div>

        {/* Upgrade CTAs per Package */}
        <div>
          <h2 className="font-display text-lg font-bold text-white mb-4">
            Upgrade Your Terminal
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className={`rounded-2xl p-5 border flex flex-col justify-between ${
                  pkg.is_highlighted
                    ? "glass-card-red border-blaze-500/45"
                    : "glass-card border-white/10"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-white">
                      {pkg.name}
                    </span>
                    {pkg.badge && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-blaze-600/25 text-blaze-300">
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-white">
                    {formatLKR(pkg.discount_price_lkr ?? pkg.price_lkr)}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">{pkg.description}</p>
                </div>
                <Link
                  href={`/dashboard/upgrade?plan=${pkg.slug}`}
                  className="mt-4 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-2.5 text-xs font-semibold text-white"
                >
                  Upgrade to {pkg.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // PREMIUM USER VIEW
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            <Crown className="h-3.5 w-3.5" />
            QUANTUM SCANNER LIVE FEED
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Premium Signal Terminal
          </h1>
        </div>
        <Link
          href="/dashboard/downloads"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2.5 text-xs font-semibold text-white shadow-blaze-sm"
        >
          <Smartphone className="h-4 w-4" />
          Download Android APK
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Signals Loaded"
          value={analytics.total}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Active Setups"
          value={analytics.active}
          highlight
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          label="Verified Win Rate"
          value={analytics.total > 0 ? `${analytics.winRate}%` : "—"}
        />
        <StatCard
          label="Cumulative ROE"
          value={`${analytics.totalPnl >= 0 ? "+" : ""}${analytics.totalPnl.toFixed(1)}%`}
        />
      </div>

      {/* Safe A+ Highlight */}
      {safeSignals.length > 0 && (
        <div className="glass-card-red rounded-2xl p-5 border border-blaze-500/40">
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-2 font-display text-base font-bold text-white">
              <Flame className="h-5 w-5 text-blaze-400" />
              Safe A+ High-Conviction Alerts ({safeSignals.length})
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {safeSignals.slice(0, 2).map((sig) => (
              <SignalCard key={sig.id} signal={sig} />
            ))}
          </div>
        </div>
      )}

      {/* Performance Analytics Chart */}
      {analytics.chartData.length > 0 && (
        <div className="glass-card rounded-2xl p-5 border border-white/10">
          <h3 className="font-display text-base font-bold text-white mb-4">
            Recent Signal ROE (%) & Conviction Trend
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.chartData}>
                <defs>
                  <linearGradient id="blazeArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF2D2D" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#E10600" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D0D10",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="pnl"
                  stroke="#FF2D2D"
                  strokeWidth={2}
                  fill="url(#blazeArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="glass-card rounded-2xl p-4 border border-white/10 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={pairFilter}
            onChange={(e) => setPairFilter(e.target.value)}
            placeholder="Filter pair (e.g. BTCUSDT)..."
            className="w-full rounded-xl bg-black/50 border border-white/10 pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-blaze-500"
          />
        </div>
        <select
          value={dirFilter}
          onChange={(e) => setDirFilter(e.target.value as "ALL" | "LONG" | "SHORT")}
          className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
        >
          <option value="ALL">All Directions</option>
          <option value="LONG">LONG</option>
          <option value="SHORT">SHORT</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="active">Active</option>
          <option value="tp1_hit">TP1 Hit</option>
          <option value="tp2_hit">TP2 Hit</option>
          <option value="tp3_hit">TP3 Hit</option>
          <option value="sl_hit">SL Hit</option>
        </select>
        <button
          type="button"
          onClick={() => setSafeOnly((v) => !v)}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
            safeOnly
              ? "bg-blaze-600 text-white border-blaze-500"
              : "bg-white/5 text-zinc-300 border-white/10"
          }`}
        >
          Safe A+ Only
        </button>
      </div>

      {/* Feed */}
      <div className="space-y-4">
        {filteredSignals.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-zinc-400">
            No signals match the active filters.
          </div>
        ) : (
          filteredSignals.map((sig) => <SignalCard key={sig.id} signal={sig} />)
        )}
      </div>
    </div>
  );
}
