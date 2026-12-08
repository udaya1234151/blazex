import React from "react";
import Link from "next/link";
import { BlazeLogo } from "@/components/ui/BlazeLogo";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#050505] text-zinc-300 py-14 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto glass-card rounded-2xl p-8 border border-white/10 space-y-6">
        <Link href="/">
          <BlazeLogo />
        </Link>
        <h1 className="font-display text-3xl font-bold text-white">
          Privacy Policy
        </h1>
        <div className="space-y-4 text-sm leading-relaxed">
          <p>
            BlazeX Software Solutions respects your privacy and minimizes data
            collection to what is strictly necessary to secure and operate your
            membership terminal.
          </p>
          <h2 className="font-display text-lg font-bold text-white">
            1. Information Collected
          </h2>
          <p>
            We store your account email, display name, optional WhatsApp phone
            number, subscription status, and security session metadata (IP
            address and browser/device fingerprint) to prevent unauthorized
            account sharing and brute-force attacks.
          </p>
          <h2 className="font-display text-lg font-bold text-white">
            2. Cookies & Local Preferences
          </h2>
          <p>
            Essential authentication cookies are managed via Firebase Auth
            session cookies. We also store your language preference (English /
            Sinhala) locally in your browser.
          </p>
        </div>
        <Link href="/" className="inline-block text-xs text-blaze-400 hover:underline">
          ← Return to Home
        </Link>
      </div>
    </div>
  );
}
