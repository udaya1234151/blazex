"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Flame,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { LandingContent } from "@/types/database";
import type { PublicTickerItem } from "@/lib/data";

export function HeroSection({
  hero,
  tickerItems = [],
}: {
  hero: LandingContent["hero"];
  tickerItems?: PublicTickerItem[];
}) {
  const { t } = useLanguage();
  const topLive = tickerItems[0] || null;

  return (
    <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 sm:pb-24">
      {/* Live Admin-Published Signal Ticker Marquee */}
      <div className="mb-10 border-y border-white/[0.06] bg-black/50 backdrop-blur-md py-2.5 overflow-hidden">
        {tickerItems.length > 0 ? (
          <div className="flex w-max animate-marquee gap-6">
            {[...tickerItems, ...tickerItems].map((item, idx) => (
              <div
                key={`${item.pair}-${idx}`}
                className="flex items-center gap-2.5 text-xs font-mono whitespace-nowrap px-3 border-r border-white/10"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-blaze-500 animate-pulse" />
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
                <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-200">
                  {item.status}
                </span>
                {item.winRate !== undefined && item.winRate > 0 && (
                  <span className="text-zinc-300">{item.winRate}% WR</span>
                )}
                {item.pnlPercent !== 0 && (
                  <span
                    className={
                      item.pnlPercent > 0
                        ? "text-emerald-400 font-semibold"
                        : "text-blaze-400 font-semibold"
                    }
                  >
                    {item.pnlPercent > 0 ? "+" : ""}
                    {item.pnlPercent}%
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-7xl px-4 flex items-center justify-center gap-2.5 text-xs font-mono text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              BLAZEX QUANTUM TERMINAL ONLINE · LIVE SIGNALS PUBLISHED BY ADMIN DESK
            </span>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="lg:col-span-7 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-blaze-600/15 border border-blaze-500/35 px-3.5 py-1.5 text-[11px] font-mono font-semibold tracking-wider text-blaze-400 mb-6 shadow-blaze-sm">
              <span className="h-2 w-2 rounded-full bg-blaze-500 animate-ping" />
              {hero.badge || t.heroTag}
            </div>

            <h1 className="font-display text-[2.2rem] sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.02] sm:leading-[0.98] text-white">
              {hero.headline.split(".").length > 1 ? (
                <>
                  <span>{hero.headline.split(".")[0]}.</span>
                  <br />
                  <span className="text-gradient-fire">
                    {hero.headline.split(".").slice(1).join(".")}
                  </span>
                </>
              ) : (
                <span className="text-gradient-blaze">{hero.headline}</span>
              )}
            </h1>

            <p className="mt-6 text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              {hero.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <Link href="/register">
                <MagneticButton variant="primary" className="px-7 py-3.5 text-base">
                  <span>{hero.cta_primary || t.ctaStartFree}</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </Link>
              <a href="#pricing">
                <MagneticButton variant="secondary" className="px-7 py-3.5 text-base">
                  <Flame className="h-4 w-4 text-blaze-400" />
                  <span>{hero.cta_secondary || t.ctaGoPremium}</span>
                </MagneticButton>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Verified Admin-Only Signals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-blaze-400" />
                Native Android APK Terminal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-400" />
                1-Hour Autonomous Scan Worker
              </span>
            </div>
          </motion.div>

          {/* Right Android Phone Mockup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.15 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="relative w-full max-w-[300px] sm:max-w-[330px]">
              <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-blaze-600/35 via-blaze-500/10 to-transparent blur-3xl" />

              <div className="relative rounded-[2.6rem] border-[6px] border-zinc-800 bg-[#070709] p-3 shadow-[0_24px_80px_rgba(225,6,0,0.28)] overflow-hidden">
                <div className="mx-auto mb-2.5 h-2.5 w-16 rounded-full bg-zinc-900 border border-white/5 flex items-center justify-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-[#160809] to-[#0B0B0E] border border-blaze-500/30 p-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="font-display text-xs font-bold tracking-wider uppercase text-white">
                        Quantum Scanner
                      </span>
                    </div>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-blaze-600/25 text-blaze-400 border border-blaze-500/40">
                      14/14 LIVE
                    </span>
                  </div>

                  {/* Live Admin Signal Summary Card */}
                  <div className="mt-3 rounded-xl bg-black/70 border border-white/10 p-3">
                    {topLive ? (
                      <>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-display text-sm font-bold text-white">
                              {topLive.pair}
                            </span>
                            <span
                              className={`ml-2 font-mono text-[10px] px-1.5 py-0.5 rounded ${
                                topLive.direction === "LONG"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-blaze-600/20 text-blaze-400"
                              }`}
                            >
                              {topLive.direction}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-blaze-600 text-white">
                            {topLive.safeAPlus ? "SAFE A+" : topLive.status}
                          </span>
                        </div>

                        <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                          <div className="rounded-lg bg-white/5 p-1.5">
                            <span className="text-zinc-500 block">ENTRY</span>
                            <span className="text-zinc-300 font-bold">MEMBERS</span>
                          </div>
                          <div className="rounded-lg bg-emerald-500/10 p-1.5">
                            <span className="text-zinc-400 block">TP</span>
                            <span className="text-emerald-400 font-bold">LOCKED</span>
                          </div>
                          <div className="rounded-lg bg-blaze-600/15 p-1.5">
                            <span className="text-zinc-400 block">SL</span>
                            <span className="text-blaze-400 font-bold">LOCKED</span>
                          </div>
                        </div>

                        <div className="mt-2.5">
                          <div className="flex justify-between text-[10px] font-mono mb-1">
                            <span className="text-zinc-400">WIN RATE</span>
                            <span className="text-emerald-400 font-bold">
                              {topLive.winRate ? `${topLive.winRate}%` : "ADMIN VERIFIED"}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blaze-600 via-blaze-400 to-emerald-400"
                              style={{ width: `${topLive.winRate || 90}%` }}
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="py-3 text-center">
                        <span className="font-mono text-[11px] font-bold text-white block">
                          TERMINAL READY
                        </span>
                        <span className="text-[10px] text-zinc-400 block mt-1">
                          Sign in to view Coin, Entry, TP, SL & Win Rate when Admin publishes.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Mini Pulse Bars */}
                  <div className="mt-3 rounded-xl bg-black/60 border border-white/[0.07] p-3">
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mb-2">
                      <span className="inline-flex items-center gap-1">
                        <Activity className="h-3 w-3 text-blaze-400" />
                        ADMIN SIGNAL STREAM
                      </span>
                      <span className="text-emerald-400">SYNCED</span>
                    </div>
                    <div className="flex items-end gap-1 h-12">
                      {[35, 58, 42, 74, 61, 88, 79, 95, 68, 84, 92, 100].map(
                        (h, i) => (
                          <div
                            key={i}
                            className="flex-1 rounded-t bg-gradient-to-t from-blaze-700 to-blaze-400 opacity-85"
                            style={{ height: `${h}%` }}
                          />
                        )
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-[10px] font-mono">
                    <span className="text-zinc-400">LIVE FEED</span>
                    <span className="text-white font-semibold">
                      COIN · ENTRY · TP · SL
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
