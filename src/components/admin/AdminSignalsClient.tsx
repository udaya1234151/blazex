"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  Cpu,
  Flame,
  Loader2,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  Signal,
  SignalConfirmation,
  SignalDirection,
  SignalStatus,
  SignalType,
} from "@/types/database";
import { SignalCard } from "@/components/signals/SignalCard";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { StatCard } from "@/components/ui/StatCard";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminSignalsClient({
  initialSignals,
  hasFreeToday,
  freeTodayCount = 0,
}: {
  initialSignals: Signal[];
  hasFreeToday: boolean;
  freeTodayCount?: number;
}) {
  const { toast } = useToast();
  const [signals, setSignals] = useState<Signal[]>(initialSignals);
  const [tab, setTab] = useState<"publisher" | "manage" | "analytics">("publisher");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiScanning, setAiScanning] = useState(false);
  const [aiPairInput, setAiPairInput] = useState("AUTO");
  const [allPairs, setAllPairs] = useState<
    Array<{ symbol: string; quoteVolume: number; priceChangePercent: number }>
  >([]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/signals/ai-generate")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.ok && Array.isArray(json.pairs)) {
          setAllPairs(json.pairs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const [aiScannedList, setAiScannedList] = useState<
    Array<{
      pair: string;
      direction: string;
      confirmations_passed: number;
      confirmations_total: number;
      win_rate: number;
    }>
  >([]);

  const [form, setForm] = useState({
    type: "premium" as SignalType,
    pair: "",
    direction: "LONG" as SignalDirection,
    entryPrice: "",
    tp1: "",
    tp2: "",
    tp3: "",
    sl: "",
    winRate: "88",
    leverage: "10x Isolated",
    convictionScore: 18,
    aiGenerated: false,
    confirmations: [] as SignalConfirmation[],
    grade: "A+",
    safeAPlus: true,
    riskLevel: "Low",
    chartImageUrl: "",
    notes: "",
    pinned: false,
    scheduledFor: "",
    notifyPremium: true,
  });

  const previewSignal: Signal = {
    id: "preview",
    type: form.type,
    pair: form.pair.toUpperCase() || "COINUSDT",
    direction: form.direction,
    entry_price: Number(form.entryPrice) || 0,
    tp1: Number(form.tp1) || 0,
    tp2: Number(form.tp2) || 0,
    tp3: Number(form.tp3) || 0,
    sl: Number(form.sl) || 0,
    leverage: form.leverage,
    conviction_score: Number(form.convictionScore),
    win_rate: Number(form.winRate) || 0,
    ai_generated: form.aiGenerated,
    confirmations: form.confirmations,
    grade: form.grade,
    safe_a_plus: form.safeAPlus,
    risk_level: form.riskLevel,
    status: form.scheduledFor ? "scheduled" : "active",
    pnl_percent: 0,
    chart_image_url: form.chartImageUrl,
    notes: form.notes,
    pinned: form.pinned,
    archived: false,
    scheduled_for: form.scheduledFor || null,
    published_at: new Date().toISOString(),
    created_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const publishSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/signals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to publish");
      setSignals((prev) => [json.signal, ...prev]);
      toast({
        type: "success",
        title: form.scheduledFor
          ? `${form.pair} scheduled`
          : `${form.pair} ${form.type.toUpperCase()} signal published`,
      });
      setForm((f) => ({
        ...f,
        pair: "",
        entryPrice: "",
        tp1: "",
        tp2: "",
        tp3: "",
        sl: "",
        aiGenerated: false,
        confirmations: [],
        notes: "",
        chartImageUrl: "",
      }));
    } catch (err) {
      toast({
        type: "error",
        title: "Publish failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const runAiGenerator = async (
    autoPublishType: "none" | "free" | "premium",
    publishCount: 1 | 2 = 1
  ) => {
    setAiScanning(true);
    try {
      const res = await fetch("/api/admin/signals/ai-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoScan: aiPairInput === "AUTO",
          pair: aiPairInput === "AUTO" ? undefined : aiPairInput,
          autoPublishType,
          publishCount,
          notifyPremium: form.notifyPremium,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "AI scan failed");

      const g = json.generated;
      if (Array.isArray(json.scannedSummary)) {
        setAiScannedList(json.scannedSummary);
      }

      setForm((f) => ({
        ...f,
        type: autoPublishType === "none" ? "free" : autoPublishType,
        pair: g.pair,
        direction: g.direction,
        entryPrice: String(g.entry_price),
        tp1: String(g.tp1),
        tp2: String(g.tp2),
        tp3: String(g.tp3),
        sl: String(g.sl),
        winRate: String(g.win_rate),
        leverage: g.leverage,
        convictionScore: g.conviction_score,
        aiGenerated: true,
        confirmations: g.confirmations || [],
        grade: g.grade,
        safeAPlus: g.safe_a_plus,
        riskLevel: g.risk_level,
        notes: g.notes,
        pinned: autoPublishType === "free",
      }));

      const publishedList: Signal[] = Array.isArray(json.publishedSignals)
        ? json.publishedSignals
        : json.publishedSignal
        ? [json.publishedSignal]
        : [];

      if (publishedList.length > 0) {
        setSignals((prev) => [...publishedList, ...prev]);
        toast({
          type: "success",
          title:
            publishedList.length > 1
              ? `Published ${publishedList.length} AI Free Signals (${publishedList
                  .map((s) => s.pair)
                  .join(" & ")})`
              : `AI ${g.pair} ${g.direction} published (${g.confirmations_passed}/${g.confirmations_total} confirmations)`,
          description: `Scanned ${json.totalUniverse ?? allPairs.length} Binance Futures coins · Est. Winrate: ${g.win_rate}%`,
        });
      } else {
        toast({
          type: "success",
          title: `AI Scan Ready: ${g.pair} ${g.direction}`,
          description: `${g.confirmations_passed}/${g.confirmations_total} live confirmations passed (${g.win_rate}% Winrate). Review & publish below.`,
        });
      }
      setTab("publisher");
    } catch (err) {
      toast({
        type: "error",
        title: "AI Scan Error",
        description: err instanceof Error ? err.message : "Could not scan Binance Futures",
      });
    } finally {
      setAiScanning(false);
    }
  };

  const updateSignal = async (id: string, updates: Partial<Signal>) => {
    const res = await fetch("/api/admin/signals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: json.error || "Update failed" });
      return;
    }
    setSignals((prev) => prev.map((s) => (s.id === id ? json.signal : s)));
    toast({ type: "success", title: "Signal updated" });
  };

  const duplicateToPublisher = (s: Signal) => {
    setForm({
      type: s.type,
      pair: s.pair,
      direction: s.direction,
      entryPrice: String(s.entry_price),
      tp1: String(s.tp1),
      tp2: s.tp2 > 0 ? String(s.tp2) : "",
      tp3: s.tp3 > 0 ? String(s.tp3) : "",
      sl: String(s.sl),
      winRate: String(s.win_rate ?? 88),
      leverage: s.leverage,
      convictionScore: s.conviction_score,
      aiGenerated: Boolean(s.ai_generated),
      confirmations: s.confirmations || [],
      grade: s.grade,
      safeAPlus: s.safe_a_plus,
      riskLevel: s.risk_level,
      chartImageUrl: s.chart_image_url,
      notes: s.notes,
      pinned: false,
      scheduledFor: "",
      notifyPremium: false,
    });
    setTab("publisher");
    toast({ type: "info", title: `Cloned ${s.pair} into publisher` });
  };

  const analytics = useMemo(() => {
    const closed = signals.filter((s) =>
      ["tp1_hit", "tp2_hit", "tp3_hit", "sl_hit"].includes(s.status)
    );
    const wins = closed.filter((s) => s.status !== "sl_hit");
    const winRate = closed.length
      ? Math.round((wins.length / closed.length) * 100)
      : 100;
    const safeSignals = signals.filter((s) => s.safe_a_plus);
    const safeClosed = safeSignals.filter((s) =>
      ["tp1_hit", "tp2_hit", "tp3_hit", "sl_hit"].includes(s.status)
    );
    const safeWins = safeClosed.filter((s) => s.status !== "sl_hit");
    const bestTrade = signals.reduce(
      (best, s) => (s.pnl_percent > best.pnl_percent ? s : best),
      signals[0] || ({ pair: "—", pnl_percent: 0 } as Signal)
    );
    const worstTrade = signals.reduce(
      (worst, s) => (s.pnl_percent < worst.pnl_percent ? s : worst),
      signals[0] || ({ pair: "—", pnl_percent: 0 } as Signal)
    );
    return {
      winRate,
      safeRecord: `${safeWins.length}/${safeClosed.length || safeSignals.length}`,
      bestTrade,
      worstTrade,
      scheduledQueue: signals.filter((s) => s.status === "scheduled"),
    };
  }, [signals]);

  const columns: ColumnDef<Signal>[] = [
    {
      key: "pair",
      header: "Signal",
      sortable: true,
      sortValue: (s) => s.pair,
      exportValue: (s) => `${s.pair} ${s.direction} (${s.type})`,
      render: (s) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white">{s.pair}</span>
            <span
              className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                s.direction === "LONG"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-blaze-600/20 text-blaze-400"
              }`}
            >
              {s.direction}
            </span>
            <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
              {s.type}
            </span>
            {s.safe_a_plus && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-blaze-600 text-white">
                SAFE A+
              </span>
            )}
          </div>
          <p className="font-mono text-[11px] text-zinc-400 mt-0.5">
            Entry ${s.entry_price} · TP1 ${s.tp1} · SL ${s.sl}
          </p>
        </div>
      ),
    },
    {
      key: "score",
      header: "Score",
      sortable: true,
      sortValue: (s) => s.conviction_score,
      exportValue: (s) => `${s.conviction_score}/20 (${s.grade})`,
      render: (s) => (
        <span className="font-mono text-xs text-white">
          {s.conviction_score}/20 ({s.grade})
        </span>
      ),
    },
    {
      key: "lifecycle",
      header: "Lifecycle & PnL %",
      render: (s) => (
        <div className="flex items-center gap-2">
          <select
            value={s.status}
            onChange={(e) =>
              updateSignal(s.id, { status: e.target.value as SignalStatus })
            }
            className="rounded-lg bg-black border border-white/15 px-2 py-1 font-mono text-xs text-white"
          >
            <option value="scheduled">Scheduled</option>
            <option value="active">Active</option>
            <option value="tp1_hit">TP1 Hit</option>
            <option value="tp2_hit">TP2 Hit</option>
            <option value="tp3_hit">TP3 Hit</option>
            <option value="sl_hit">SL Hit</option>
            <option value="cancelled">Cancelled</option>
            <option value="expired">Expired</option>
          </select>
          <input
            type="number"
            step="0.1"
            defaultValue={s.pnl_percent}
            onBlur={(e) =>
              updateSignal(s.id, { pnl_percent: Number(e.target.value) })
            }
            className="w-20 rounded-lg bg-black border border-white/15 px-2 py-1 font-mono text-xs text-white"
            title="PnL %"
          />
        </div>
      ),
    },
    {
      key: "actions",
      header: "Tools",
      render: (s) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => updateSignal(s.id, { pinned: !s.pinned })}
            className={`p-1.5 rounded-lg border ${
              s.pinned
                ? "bg-blaze-600/20 border-blaze-500/40 text-blaze-400"
                : "bg-white/5 border-white/10 text-zinc-400"
            }`}
            title="Pin signal"
          >
            <Pin className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => duplicateToPublisher(s)}
            className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
            title="Duplicate as template"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => updateSignal(s.id, { archived: !s.archived })}
            className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
            title={s.archived ? "Unarchive" : "Archive"}
          >
            <Archive className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setDeleteId(s.id)}
            className="p-1.5 rounded-lg bg-blaze-600/15 border border-blaze-500/30 text-blaze-400"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            SIGNAL OPERATIONS
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Signals Manager
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["publisher", "Publisher + Preview"],
              ["manage", `All Signals (${signals.length})`],
              ["analytics", "Performance Analytics"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-xl px-3.5 sm:px-4 py-2 text-xs font-semibold border transition ${
                tab === id
                  ? "bg-blaze-600 text-white border-blaze-500"
                  : "bg-white/5 text-zinc-300 border-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!hasFreeToday && (
        <div className="rounded-2xl bg-blaze-600/15 border border-blaze-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blaze-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-blaze-400 shrink-0" />
            <span>
              <strong>Daily Free Quota ({freeTodayCount}/2):</strong>{" "}
              {freeTodayCount === 0
                ? "No free signals have been published today. Publish or AI-generate 2 free signals below."
                : "1 of 2 daily free signals published today. Publish 1 more or use AI Generate."}
            </span>
          </div>
          <button
            onClick={() => {
              setForm((f) => ({ ...f, type: "free", safeAPlus: false }));
              setTab("publisher");
            }}
            className="rounded-lg bg-blaze-600 px-3 py-1.5 font-semibold text-white shrink-0"
          >
            Switch to Free Publisher
          </button>
        </div>
      )}

      {tab === "publisher" && (
        <div className="space-y-6">
          {/* AI 22-Confirmation Live Generator Panel */}
          <div className="glass-card-red rounded-2xl p-5 border border-blaze-500/40 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-sky-400">
                  <Cpu className="h-3.5 w-3.5" />
                  LIVE BINANCE FUTURES · 22-FACTOR QUANTUM AI ENGINE
                </span>
                <h2 className="font-display text-lg font-bold text-white mt-0.5">
                  AI High-Accuracy Signal Generator (20+ Confirmations)
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Analyzes real-time 15m/1H/4H EMAs, RSI, MACD, Bollinger, ADX, VWAP, Fibonacci, ATR, Funding & Order Book walls.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={aiPairInput}
                  onChange={(e) => setAiPairInput(e.target.value)}
                  className="rounded-xl bg-black/70 border border-white/15 px-3 py-2 font-mono text-xs text-white max-w-[260px]"
                >
                  <option value="AUTO">
                    All Binance Futures Coins ({allPairs.length > 0 ? allPairs.length : "300+"} · Auto-Scan)
                  </option>
                  {allPairs.length > 0 ? (
                    allPairs.map((p) => (
                      <option key={p.symbol} value={p.symbol}>
                        {p.symbol} ({p.priceChangePercent >= 0 ? "+" : ""}
                        {p.priceChangePercent.toFixed(1)}%)
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="BTCUSDT">BTCUSDT</option>
                      <option value="ETHUSDT">ETHUSDT</option>
                      <option value="SOLUSDT">SOLUSDT</option>
                      <option value="BNBUSDT">BNBUSDT</option>
                      <option value="XRPUSDT">XRPUSDT</option>
                      <option value="SUIUSDT">SUIUSDT</option>
                      <option value="DOGEUSDT">DOGEUSDT</option>
                      <option value="AVAXUSDT">AVAXUSDT</option>
                    </>
                  )}
                </select>

                <button
                  type="button"
                  disabled={aiScanning}
                  onClick={() => runAiGenerator("none", 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition disabled:opacity-50"
                >
                  {aiScanning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                  )}
                  Scan &amp; Fill Form
                </button>

                <button
                  type="button"
                  disabled={aiScanning}
                  onClick={() => runAiGenerator("free", 2)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-4 py-2 text-xs font-semibold text-white shadow-blaze-sm transition disabled:opacity-50"
                >
                  {aiScanning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Flame className="h-3.5 w-3.5" />
                  )}
                  AI Generate &amp; Publish 2 Free Signals
                </button>
              </div>
            </div>

            {aiScannedList.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                {aiScannedList.map((item) => (
                  <button
                    key={item.pair}
                    type="button"
                    onClick={() => {
                      setAiPairInput(item.pair);
                    }}
                    className="rounded-lg bg-black/50 border border-white/10 hover:border-blaze-500/40 px-2.5 py-1 font-mono text-[11px] text-zinc-200 flex items-center gap-1.5"
                  >
                    <span className="font-bold text-white">{item.pair}</span>
                    <span
                      className={
                        item.direction === "LONG"
                          ? "text-emerald-400"
                          : "text-blaze-400"
                      }
                    >
                      {item.direction}
                    </span>
                    <span className="text-sky-300">
                      {item.confirmations_passed}/{item.confirmations_total}
                    </span>
                    <span className="text-zinc-400">{item.win_rate}%</span>
                  </button>
                ))}
              </div>
            )}

            {form.confirmations.length > 0 && (
              <div className="pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono uppercase tracking-wider text-zinc-400">
                    22-Factor Live Confirmation Matrix
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {form.confirmations.filter((c) => c.passed).length}/
                    {form.confirmations.length} Confirmations Passed
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {form.confirmations.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-lg bg-black/50 border border-white/[0.06] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        {c.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                        )}
                        <span className={c.passed ? "text-zinc-200 truncate" : "text-zinc-500 truncate"}>
                          {c.name}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                        {c.timeframe}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={publishSignal}
            className="xl:col-span-6 glass-card rounded-2xl p-6 border border-white/10 space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Tier</label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({ ...form, type: e.target.value as SignalType })
                  }
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-sm text-white"
                >
                  <option value="free">Free Daily Signal (1/day)</option>
                  <option value="premium">Premium Signal</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Direction
                </label>
                <select
                  value={form.direction}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      direction: e.target.value as SignalDirection,
                    })
                  }
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-sm text-white"
                >
                  <option value="LONG">LONG</option>
                  <option value="SHORT">SHORT</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Coin / Pair *
                </label>
                <input
                  required
                  placeholder="BTCUSDT"
                  value={form.pair}
                  onChange={(e) => setForm({ ...form, pair: e.target.value })}
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-sm uppercase text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Winrate (%) *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  placeholder="88"
                  value={form.winRate}
                  onChange={(e) =>
                    setForm({ ...form, winRate: e.target.value })
                  }
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Leverage
                </label>
                <input
                  required
                  value={form.leverage}
                  onChange={(e) =>
                    setForm({ ...form, leverage: e.target.value })
                  }
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {(
                [
                  ["entryPrice", "Entry *", true, "0.00"],
                  ["tp1", "TP (Target 1) *", true, "0.00"],
                  ["sl", "Stop Loss (SL) *", true, "0.00"],
                  ["tp2", "TP2 (Opt)", false, "Optional"],
                  ["tp3", "TP3 (Opt)", false, "Optional"],
                ] as const
              ).map(([field, label, isReq, ph]) => (
                <div key={field}>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    {label}
                  </label>
                  <input
                    required={isReq}
                    type="number"
                    step="any"
                    placeholder={ph}
                    value={form[field]}
                    onChange={(e) =>
                      setForm({ ...form, [field]: e.target.value })
                    }
                    className="w-full rounded-xl bg-black/60 border border-white/10 px-2.5 py-2 font-mono text-xs text-white"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Conviction (0–20)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={form.convictionScore}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      convictionScore: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Grade</label>
                <input
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value })}
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Schedule (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={form.scheduledFor}
                  onChange={(e) =>
                    setForm({ ...form, scheduledFor: e.target.value })
                  }
                  className="w-full rounded-xl bg-black/60 border border-white/10 px-2.5 py-2 text-xs text-white"
                />
              </div>
            </div>

            <ImageUploader
              value={form.chartImageUrl}
              onChange={(url) => setForm({ ...form, chartImageUrl: url })}
              folder="signals"
              label="Chart Image (Optional)"
            />

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Analyst Notes
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="EMA confluence, order-book wall, invalidation rule..."
                className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.safeAPlus}
                  onChange={(e) =>
                    setForm({ ...form, safeAPlus: e.target.checked })
                  }
                  className="accent-blaze-600"
                />
                <Flame className="h-3.5 w-3.5 text-blaze-400" />
                Safe A+ Setup
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.pinned}
                  onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                  className="accent-blaze-600"
                />
                Pin to Top
              </label>
              {form.type === "premium" && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.notifyPremium}
                    onChange={(e) =>
                      setForm({ ...form, notifyPremium: e.target.checked })
                    }
                    className="accent-blaze-600"
                  />
                  Notify All Premium Users Instantly
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white shadow-blaze-md"
            >
              <Plus className="h-4 w-4" />
              {submitting
                ? "Publishing..."
                : form.scheduledFor
                ? "Queue Scheduled Signal"
                : `Publish ${form.type.toUpperCase()} Signal`}
            </button>
          </form>

          <div className="xl:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                Live User Card Preview
              </h3>
              <span className="font-mono text-xs text-zinc-500">
                Scheduled Queue: {analytics.scheduledQueue.length}
              </span>
            </div>
            <SignalCard signal={previewSignal} />
          </div>
        </div>
        </div>
      )}

      {tab === "manage" && (
        <DataTable
          data={signals}
          columns={columns}
          getRowId={(s) => s.id}
          searchPlaceholder="Search pair, grade, or notes..."
          searchKeys={(s) => `${s.pair} ${s.type} ${s.grade} ${s.notes}`}
          csvFilename="blazex-signals.csv"
        />
      )}

      {tab === "analytics" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Overall Win Rate" value={`${analytics.winRate}%`} highlight />
          <StatCard label="Safe A+ Record" value={analytics.safeRecord} />
          <StatCard
            label="Best Trade"
            value={`${analytics.bestTrade.pair} +${analytics.bestTrade.pnl_percent}%`}
          />
          <StatCard
            label="Worst Trade"
            value={`${analytics.worstTrade.pair} ${analytics.worstTrade.pnl_percent}%`}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Signal"
        description="Permanently delete this signal from the database?"
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!deleteId) return;
          await fetch(`/api/admin/signals?id=${deleteId}`, {
            method: "DELETE",
          });
          setSignals((prev) => prev.filter((s) => s.id !== deleteId));
          setDeleteId(null);
          toast({ type: "success", title: "Signal deleted" });
        }}
      />
    </div>
  );
}
