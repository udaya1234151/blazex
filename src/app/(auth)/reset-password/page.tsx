"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmPasswordReset, updatePassword } from "firebase/auth";
import { Lock, Check } from "lucide-react";
import { getClientAuth } from "@/lib/firebase/client";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { SpotlightGrid } from "@/components/ui/SpotlightGrid";
import { useToast } from "@/components/providers/ToastProvider";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast({ type: "error", title: "Minimum 8 characters required" });
      return;
    }

    setLoading(true);
    try {
      const auth = getClientAuth();
      const oobCode = params.get("oobCode");
      if (oobCode) {
        await confirmPasswordReset(auth, oobCode, password);
        toast({ type: "success", title: "Password reset! Sign in now." });
        router.push("/login");
      } else if (auth.currentUser) {
        await updatePassword(auth.currentUser, password);
        toast({ type: "success", title: "Password updated" });
        router.push("/dashboard");
      } else {
        throw new Error("Missing reset code. Request a new password reset link.");
      }
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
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
            Set New Password
          </h1>
          <form onSubmit={handleUpdate} className="mt-5 space-y-4">
            <div className="relative">
              <Lock className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New strong password"
                className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white"
            >
              <Check className="h-4 w-4" />
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050505]" />}>
      <ResetForm />
    </Suspense>
  );
}
