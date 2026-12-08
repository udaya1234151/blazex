import React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { BlazeLogo } from "@/components/ui/BlazeLogo";

export default function RiskDisclosurePage() {
  return (
    <div className="min-h-screen bg-[#050505] text-zinc-300 py-14 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto glass-card-red rounded-2xl p-8 border border-blaze-500/40 space-y-6">
        <Link href="/">
          <BlazeLogo />
        </Link>
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-blaze-400" />
          <h1 className="font-display text-3xl font-bold text-white">
            Risk Disclosure
          </h1>
        </div>
        <div className="space-y-4 text-sm leading-relaxed">
          <p className="font-semibold text-white">
            Trading involves risk. Not financial advice.
          </p>
          <p>
            Leveraged cryptocurrency futures trading carries a high level of
            risk and may not be suitable for all investors. High leverage can
            work both for and against you, potentially resulting in the total
            loss of deposited margin capital.
          </p>
          <p>
            Past performance—including Safe A+ 20/20 historical streaks or
            published ROE percentages—does not guarantee future results. Always
            use stop-loss orders, isolated margin, and conservative risk sizing
            via the BlazeX Money Manager.
          </p>
        </div>
        <Link href="/" className="inline-block text-xs text-blaze-400 hover:underline">
          ← Return to Home
        </Link>
      </div>
    </div>
  );
}
