"use client";

import React, { useMemo, useState } from "react";
import { Calculator, ShieldCheck, AlertTriangle } from "lucide-react";

export function MoneyManager() {
  const [balance, setBalance] = useState(1000);
  const [riskPct, setRiskPct] = useState(1.5);
  const [entry, setEntry] = useState(96420);
  const [sl, setSl] = useState(95480);
  const [tp, setTp] = useState(98200);
  const [leverage, setLeverage] = useState(10);

  const metrics = useMemo(() => {
    const riskUsd = (balance * riskPct) / 100;
    const slDistPct = entry > 0 ? Math.abs(entry - sl) / entry : 0;
    const tpDistPct = entry > 0 ? Math.abs(tp - entry) / entry : 0;
    const positionNotional = slDistPct > 0 ? riskUsd / slDistPct : 0;
    const qty = entry > 0 ? positionNotional / entry : 0;
    const requiredMargin = leverage > 0 ? positionNotional / leverage : positionNotional;
    const potentialProfit = positionNotional * tpDistPct;
    const rr = riskUsd > 0 ? potentialProfit / riskUsd : 0;
    const liqBufferPct = leverage > 0 ? (100 / leverage) * 0.9 : 100;
    const isOverLeveraged = slDistPct * 100 >= liqBufferPct;

    return {
      riskUsd,
      slDistPct: slDistPct * 100,
      positionNotional,
      qty,
      requiredMargin,
      potentialProfit,
      rr,
      liqBufferPct,
      isOverLeveraged,
    };
  }, [balance, riskPct, entry, sl, tp, leverage]);

  return (
    <div className="glass-card rounded-2xl p-6 border border-white/10">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-blaze-600/20 border border-blaze-500/40 flex items-center justify-center text-blaze-400">
          <Calculator className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            BlazeX Money Manager
          </h2>
          <p className="text-xs text-zinc-400">
            Binance USDT-M Isolated Futures position sizing & liquidation guard
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Account Balance (USDT)
            </label>
            <input
              type="number"
              min={1}
              value={balance}
              onChange={(e) => setBalance(Number(e.target.value))}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Risk Per Trade (%)
            </label>
            <input
              type="number"
              step="0.1"
              min={0.1}
              max={25}
              value={riskPct}
              onChange={(e) => setRiskPct(Number(e.target.value))}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Entry Price ($)
            </label>
            <input
              type="number"
              step="any"
              value={entry}
              onChange={(e) => setEntry(Number(e.target.value))}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Stop Loss Price ($)
            </label>
            <input
              type="number"
              step="any"
              value={sl}
              onChange={(e) => setSl(Number(e.target.value))}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Take Profit Target ($)
            </label>
            <input
              type="number"
              step="any"
              value={tp}
              onChange={(e) => setTp(Number(e.target.value))}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Isolated Leverage (x)
            </label>
            <input
              type="number"
              min={1}
              max={125}
              value={leverage}
              onChange={(e) => setLeverage(Number(e.target.value))}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/50 border border-white/10 p-4">
              <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                Max Risk Amount
              </span>
              <p className="mt-1 font-mono text-xl font-bold text-blaze-400">
                ${metrics.riskUsd.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl bg-black/50 border border-white/10 p-4">
              <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                Position Size (USDT)
              </span>
              <p className="mt-1 font-mono text-xl font-bold text-white">
                ${metrics.positionNotional.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl bg-black/50 border border-white/10 p-4">
              <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                Required Margin
              </span>
              <p className="mt-1 font-mono text-xl font-bold text-white">
                ${metrics.requiredMargin.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl bg-black/50 border border-white/10 p-4">
              <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                Projected Profit · R:R
              </span>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-400">
                +${metrics.potentialProfit.toFixed(2)}{" "}
                <span className="text-xs text-zinc-400">
                  (1:{metrics.rr.toFixed(2)})
                </span>
              </p>
            </div>
          </div>

          <div
            className={`rounded-xl p-4 border flex items-start gap-3 text-xs ${
              metrics.isOverLeveraged
                ? "bg-blaze-600/15 border-blaze-500/45 text-blaze-300"
                : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
            }`}
          >
            {metrics.isOverLeveraged ? (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Liquidation Warning:</strong> Stop distance (
                  {metrics.slDistPct.toFixed(2)}%) exceeds safe margin buffer (~
                  {metrics.liqBufferPct.toFixed(1)}%) at {leverage}x. Lower
                  leverage so your SL triggers before liquidation.
                </div>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Safe Margin Buffer:</strong> Contract qty{" "}
                  <span className="font-mono font-bold">
                    {metrics.qty.toFixed(4)}
                  </span>{" "}
                  · SL distance {metrics.slDistPct.toFixed(2)}% sits safely inside{" "}
                  {leverage}x isolated margin bounds.
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
