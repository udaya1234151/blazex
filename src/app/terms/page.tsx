import React from "react";
import Link from "next/link";
import { BlazeLogo } from "@/components/ui/BlazeLogo";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#050505] text-zinc-300 py-14 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto glass-card rounded-2xl p-8 border border-white/10 space-y-6">
        <Link href="/">
          <BlazeLogo />
        </Link>
        <h1 className="font-display text-3xl font-bold text-white">
          Terms of Service
        </h1>
        <p className="text-xs font-mono text-zinc-500">
          BlazeX Software Solutions · Effective Date: 2026
        </p>
        <div className="space-y-4 text-sm leading-relaxed">
          <p>
            By creating an account or accessing BlazeX Signals (web terminal or
            Android APK), you agree to abide by these Terms of Service.
          </p>
          <h2 className="font-display text-lg font-bold text-white">
            1. Educational & Analytical Infrastructure
          </h2>
          <p>
            BlazeX Signals provides algorithmic Binance Futures market telemetry,
            14-module technical confluence scores, and risk calculators. We do
            not act as a registered financial advisor, broker, or portfolio
            manager.
          </p>
          <h2 className="font-display text-lg font-bold text-white">
            2. Membership & Account Integrity
          </h2>
          <p>
            Premium subscriptions and Android APK releases are licensed strictly
            to one individual account. Sharing, redistributing, or reselling
            signals or APK binaries results in immediate account suspension.
          </p>
          <h2 className="font-display text-lg font-bold text-white">
            3. Payments & Refunds
          </h2>
          <p>
            Payments in LKR are verified manually via WhatsApp (0774337016) or
            authorized bank transfer. Due to immediate digital activation,
            refunds are handled case-by-case within 48 hours if technical access
            could not be provisioned.
          </p>
        </div>
        <Link href="/" className="inline-block text-xs text-blaze-400 hover:underline">
          ← Return to Home
        </Link>
      </div>
    </div>
  );
}
