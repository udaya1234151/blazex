"use client";

import React from "react";
import Link from "next/link";
import { Radio } from "lucide-react";
import type { Signal } from "@/types/database";
import { SignalCard } from "@/components/signals/SignalCard";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function FreeSignalTeaser({
  todayFreeSignal,
  isLoggedIn,
}: {
  todayFreeSignal: Signal | null;
  isLoggedIn: boolean;
}) {
  const { t } = useLanguage();

  return (
    <section
      id="free-signal"
      className="py-20 border-y border-white/[0.06] bg-white/[0.01]"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-blaze-400">
              DAILY SIGNAL DROP
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
              {t.freeSignalHeading}
            </h2>
          </div>
          {!isLoggedIn && (
            <Link
              href="/register"
              className="text-xs font-mono text-blaze-400 hover:text-white transition"
            >
              Create free account to reveal →
            </Link>
          )}
        </div>

        {todayFreeSignal ? (
          <SignalCard
            signal={todayFreeSignal}
            blurred={!isLoggedIn}
            lockTitle={t.lockedGuestTitle}
            lockDescription={t.lockedGuestDesc}
            lockCtaHref="/login"
            lockCtaLabel="Sign In / Register Free"
          />
        ) : (
          <div className="glass-card rounded-2xl p-8 text-center border border-white/10">
            <div className="mx-auto h-11 w-11 rounded-xl bg-blaze-600/15 border border-blaze-500/35 flex items-center justify-center text-blaze-400 mb-3">
              <Radio className="h-5 w-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Awaiting Today&apos;s Admin Signal
            </h3>
            <p className="mt-1.5 text-sm text-zinc-400 max-w-md mx-auto">
              Live signals are published exclusively by the BlazeX Admin Desk.
              {!isLoggedIn &&
                " Sign in or register free to receive today's Coin, Entry, TP, SL, and Win Rate as soon as it drops."}
            </p>
            {!isLoggedIn && (
              <Link
                href="/register"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-5 py-2.5 text-xs font-semibold text-white"
              >
                Register Free Terminal
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
