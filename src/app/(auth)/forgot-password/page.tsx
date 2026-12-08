"use client";

import React, { useState } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { getClientAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { SpotlightGrid } from "@/components/ui/SpotlightGrid";
import { useToast } from "@/components/providers/ToastProvider";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured()) {
      toast({ type: "warning", title: "Firebase not configured" });
      return;
    }

    setLoading(true);
    try {
      const auth = getClientAuth();
      await sendPasswordResetEmail(auth, email, {
        url: `${window.location.origin}/login`,
      });
      toast({
        type: "success",
        title: "Recovery link sent",
        description: "Check your email inbox to reset your password.",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#050505]">
      <SpotlightGrid />
      <div className="relative z-10 w-full max-w-md">
        <div className="flex justify-center mb-6">
          <Link href="/">
            <BlazeLogo />
          </Link>
        </div>
        <div className="glass-card rounded-2xl p-7 border border-white/10">
          <h1 className="font-display text-2xl font-bold text-white">
            Reset Password
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Enter your account email and Firebase Auth will send a recovery link.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="relative">
              <Mail className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="trader@domain.com"
                className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white"
            >
              <Send className="h-4 w-4" />
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>

          <Link
            href="/login"
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
