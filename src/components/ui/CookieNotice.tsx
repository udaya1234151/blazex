"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, X } from "lucide-react";

export function CookieNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const accepted = window.localStorage.getItem("blazex_cookie_ack");
    if (!accepted) setShow(true);
  }, []);

  const accept = () => {
    window.localStorage.setItem("blazex_cookie_ack", "1");
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 glass-card rounded-2xl p-4 border border-white/10 shadow-2xl">
      <div className="flex items-start gap-3">
        <div className="h-8 w-8 rounded-lg bg-blaze-600/20 border border-blaze-500/40 flex items-center justify-center shrink-0">
          <ShieldCheck className="h-4 w-4 text-blaze-400" />
        </div>
        <div className="flex-1 text-xs text-zinc-300 leading-relaxed">
          <p className="font-semibold text-white mb-1">Session & Security Cookies</p>
          <p>
            BlazeX Signals uses essential cookies for authenticated sessions and terminal preferences. See our{" "}
            <Link href="/privacy" className="text-blaze-400 underline hover:text-white">
              Privacy Policy
            </Link>
            .
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={accept}
              className="rounded-lg bg-blaze-600 hover:bg-blaze-500 px-3 py-1.5 text-xs font-semibold text-white transition"
            >
              Acknowledge
            </button>
            <Link
              href="/risk-disclosure"
              className="rounded-lg bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs text-zinc-300 transition"
            >
              Risk Disclosure
            </Link>
          </div>
        </div>
        <button
          onClick={accept}
          className="text-zinc-500 hover:text-white"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
