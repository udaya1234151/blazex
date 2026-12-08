"use client";

import React, { useState } from "react";
import { updatePassword } from "firebase/auth";
import { Save, Shield, Smartphone } from "lucide-react";
import type { SessionRecord, UserProfile } from "@/types/database";
import { getClientAuth } from "@/lib/firebase/client";
import { useToast } from "@/components/providers/ToastProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function ProfileClient({
  profile,
  sessions,
}: {
  profile: UserProfile;
  sessions: SessionRecord[];
}) {
  const { toast } = useToast();
  const { setLang } = useLanguage();
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone || "");
  const [language, setLanguage] = useState<"en" | "si">(
    profile.preferred_language || "en"
  );
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          preferred_language: language,
        }),
      });
      if (!res.ok) throw new Error("Failed to save profile");
      setLang(language);
      toast({ type: "success", title: "Profile updated" });
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
        description: err instanceof Error ? err.message : "Try again",
      });
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({ type: "error", title: "Minimum 8 characters required" });
      return;
    }
    try {
      const auth = getClientAuth();
      if (!auth.currentUser) {
        toast({
          type: "warning",
          title: "Re-authentication needed",
          description: "Please use Forgot Password or sign in again first.",
        });
        return;
      }
      await updatePassword(auth.currentUser, newPassword);
      setNewPassword("");
      toast({ type: "success", title: "Password updated" });
    } catch (err) {
      toast({
        type: "error",
        title: "Password update failed",
        description: err instanceof Error ? err.message : "Try signing in again",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          ACCOUNT SETTINGS
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Profile & Security
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={saveProfile}
          className="glass-card rounded-2xl p-6 border border-white/10 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">
            Trader Details
          </h2>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Email</label>
            <input
              disabled
              value={profile.email}
              className="w-full rounded-xl bg-black/40 border border-white/10 px-3.5 py-2.5 text-sm text-zinc-400"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              WhatsApp / Phone
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Preferred Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as "en" | "si")}
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="en">English</option>
              <option value="si">සිංහල (Sinhala)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>

        <div className="space-y-6">
          <form
            onSubmit={changePassword}
            className="glass-card rounded-2xl p-6 border border-white/10 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-blaze-400" />
              <h2 className="font-display text-lg font-bold text-white">
                Change Password
              </h2>
            </div>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars)"
              className="w-full rounded-xl bg-black/60 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blaze-500"
            />
            <button
              type="submit"
              className="rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-semibold text-white"
            >
              Update Password
            </button>
          </form>

          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="font-display text-lg font-bold text-white mb-3">
              Recent Login Activity
            </h2>
            <div className="space-y-2.5">
              {sessions.length === 0 ? (
                <p className="text-xs text-zinc-500">No session logs recorded.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs rounded-xl bg-black/40 border border-white/[0.06] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Smartphone className="h-3.5 w-3.5 text-blaze-400" />
                      <div>
                        <span className="text-white font-medium">
                          {s.device_info}
                        </span>
                        <span className="ml-2 font-mono text-zinc-500">
                          {s.ip_address}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`font-mono ${
                        s.is_failed_attempt ? "text-blaze-400" : "text-zinc-400"
                      }`}
                    >
                      {s.is_failed_attempt
                        ? "Failed"
                        : new Date(s.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
