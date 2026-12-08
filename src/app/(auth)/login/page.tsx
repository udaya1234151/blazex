"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { getClientAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { SpotlightGrid } from "@/components/ui/SpotlightGrid";
import { useToast } from "@/components/providers/ToastProvider";

const LoginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const establishServerSession = async (idToken: string) => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Could not create server session");
    }
    return json as { ok: true; role: string };
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = LoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast({
        type: "error",
        title: "Validation error",
        description: parsed.error.issues[0].message,
      });
      return;
    }

    if (!isFirebaseConfigured()) {
      toast({
        type: "warning",
        title: "Firebase not configured",
        description: "Configure NEXT_PUBLIC_FIREBASE_* keys in .env.local.",
      });
      return;
    }

    setLoading(true);
    try {
      const auth = getClientAuth();
      const cred = await signInWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password
      );
      const idToken = await cred.user.getIdToken();
      const session = await establishServerSession(idToken);

      toast({ type: "success", title: "Terminal unlocked" });
      const next = params.get("next");
      if (session.role === "admin") {
        router.push(next && next.startsWith("/admin") ? next : "/admin");
      } else {
        router.push(next || "/dashboard");
      }
      router.refresh();
    } catch (err) {
      await fetch("/api/auth/failed-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: parsed.data.email }),
      }).catch(() => {});

      const auth = getClientAuth();
      await signOut(auth).catch(() => {});
      toast({
        type: "error",
        title: "Login failed",
        description: err instanceof Error ? err.message : "Invalid credentials",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (!isFirebaseConfigured()) {
      toast({ type: "warning", title: "Firebase not configured" });
      return;
    }
    setLoading(true);
    try {
      const auth = getClientAuth();
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const session = await establishServerSession(idToken);

      toast({ type: "success", title: "Signed in with Google" });
      router.push(session.role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Google sign-in failed",
        description: err instanceof Error ? err.message : "Try again",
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

        <div className="glass-card rounded-2xl p-7 border border-white/10 shadow-2xl">
          <h1 className="font-display text-2xl font-bold text-white">
            Access Terminal
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Sign in with Firebase Auth to view your Binance Futures signals.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Email Address
              </label>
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
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-400">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-blaze-400 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  {showPw ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white shadow-blaze-md hover:shadow-blaze-lg transition disabled:opacity-50"
            >
              <span>{loading ? "Authenticating..." : "Sign In"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-zinc-500">
            <div className="h-px flex-1 bg-white/10" />
            <span>OR</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 py-2.5 text-sm font-medium text-white transition"
          >
            Continue with Google
          </button>

          <p className="mt-6 text-center text-xs text-zinc-400">
            New to BlazeX?{" "}
            <Link
              href="/register"
              className="text-blaze-400 font-semibold hover:underline"
            >
              Create Free Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050505]" />}>
      <LoginForm />
    </Suspense>
  );
}
