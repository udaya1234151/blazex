"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import { ArrowRight, CheckCircle2, Lock, Mail, Phone, User } from "lucide-react";
import { getClientAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { BlazeLogo } from "@/components/ui/BlazeLogo";
import { SpotlightGrid } from "@/components/ui/SpotlightGrid";
import { useToast } from "@/components/providers/ToastProvider";

const RegisterSchema = z.object({
  fullName: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().max(30).optional().default(""),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Include at least one letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = RegisterSchema.safeParse(form);
    if (!parsed.success) {
      toast({
        type: "error",
        title: "Invalid registration fields",
        description: parsed.error.issues[0].message,
      });
      return;
    }

    if (!isFirebaseConfigured()) {
      toast({ type: "warning", title: "Firebase not configured" });
      return;
    }

    setLoading(true);
    try {
      const auth = getClientAuth();
      const cred = await createUserWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password
      );
      await updateProfile(cred.user, { displayName: parsed.data.fullName });
      await sendEmailVerification(cred.user).catch(() => {});

      const idToken = await cred.user.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
        }),
      });

      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error || "Profile creation failed");
      }

      setDone(true);
      toast({
        type: "success",
        title: "Free Terminal Created",
        description: "A verification link was sent to your email.",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Registration failed",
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

        <div className="glass-card rounded-2xl p-7 border border-white/10 shadow-2xl">
          {done ? (
            <div className="text-center py-4">
              <div className="mx-auto h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 mb-4">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h1 className="font-display text-2xl font-bold text-white">
                Account Activated
              </h1>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                A verification link was sent to{" "}
                <strong className="text-white">{form.email}</strong>. Your Free
                Daily Signal terminal is ready.
              </p>
              <button
                onClick={() => {
                  router.push("/dashboard");
                  router.refresh();
                }}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Enter Free Terminal
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold text-white">
                Create Free Account
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                Every new registration starts on the Free Tier with 1 daily Binance Futures signal.
              </p>

              <form onSubmit={handleRegister} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                      placeholder="Kavinda Perera"
                      className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      placeholder="trader@domain.com"
                      className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    WhatsApp Number (Optional)
                  </label>
                  <div className="relative">
                    <Phone className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      placeholder="077XXXXXXX"
                      className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Password (min 8 chars + number)
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      type="password"
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder="••••••••"
                      className="w-full rounded-xl bg-black/60 border border-white/10 pl-10 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 py-3 text-sm font-semibold text-white shadow-blaze-md hover:shadow-blaze-lg transition disabled:opacity-50"
                >
                  <span>{loading ? "Creating Terminal..." : "Start Free"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-zinc-400">
                Already registered?{" "}
                <Link
                  href="/login"
                  className="text-blaze-400 font-semibold hover:underline"
                >
                  Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
