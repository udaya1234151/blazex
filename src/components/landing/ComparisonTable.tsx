"use client";

import React from "react";
import { Check, Lock } from "lucide-react";

const ROWS = [
  {
    feature: "Daily Signal Allowance",
    free: "2 Signals / Day",
    premium: "Unlimited Real-Time Feed",
  },
  {
    feature: "Safe A+ 20/20 Conviction Alerts",
    free: false,
    premium: true,
  },
  {
    feature: "BlazeX Android APK (Quantum Scanner)",
    free: false,
    premium: true,
  },
  {
    feature: "1-Hour Autonomous Background Worker",
    free: false,
    premium: true,
  },
  {
    feature: "Order Book & Trader Sentiment Matrix",
    free: false,
    premium: true,
  },
  {
    feature: "Money Manager (Position & Risk Calculator)",
    free: "Preview Only",
    premium: "Full Precision Suite",
  },
  {
    feature: "Signal History & Analytics",
    free: "Last 7 Days (Free Only)",
    premium: "Full History + Recharts Analytics",
  },
  {
    feature: "Priority WhatsApp Support",
    free: false,
    premium: true,
  },
];

export function ComparisonTable() {
  return (
    <section id="compare" className="py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
            ACCESS TIERS
          </span>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-white">
            Free Terminal vs. Premium Arsenal
          </h2>
        </div>

        <div className="glass-card rounded-2xl border border-white/10 overflow-hidden">
          <div className="grid grid-cols-12 border-b border-white/10 bg-white/[0.02] px-3 sm:px-5 py-3.5 sm:py-4 text-[10px] sm:text-xs font-mono uppercase tracking-wider">
            <div className="col-span-6 text-zinc-400">Capability</div>
            <div className="col-span-3 text-center text-zinc-300">Free</div>
            <div className="col-span-3 text-center text-blaze-400 font-bold">
              Premium
            </div>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {ROWS.map((row) => (
              <div
                key={row.feature}
                className="grid grid-cols-12 items-center px-3 sm:px-5 py-3.5 sm:py-4 text-xs sm:text-sm hover:bg-white/[0.02] transition"
              >
                <div className="col-span-6 text-zinc-200 font-medium pr-2 sm:pr-3 leading-snug">
                  {row.feature}
                </div>
                <div className="col-span-3 flex justify-center text-center text-[11px] sm:text-xs text-zinc-400 px-1">
                  {typeof row.free === "boolean" ? (
                    row.free ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Lock className="h-4 w-4 text-zinc-600" />
                    )
                  ) : (
                    <span>{row.free}</span>
                  )}
                </div>
                <div className="col-span-3 flex justify-center text-center text-xs font-semibold text-white">
                  {typeof row.premium === "boolean" ? (
                    row.premium ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <Lock className="h-4 w-4 text-zinc-600" />
                    )
                  ) : (
                    <span className="text-emerald-400">{row.premium}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
