import React from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { Lock } from "lucide-react";
import { requireMember } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import { firestoreRestListCollection } from "@/lib/firebase/token-verifier";
import type { AppRelease } from "@/types/database";
import { DownloadsClient } from "@/components/dashboard/DownloadsClient";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  const auth = await requireMember();

  if (!auth.isPremiumActive) {
    return (
      <div className="glass-card-red rounded-2xl p-8 sm:p-12 text-center border border-blaze-500/40 max-w-2xl mx-auto mt-8">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-blaze-600/20 border border-blaze-500/40 flex items-center justify-center text-blaze-400 mb-4">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">
          Android App Locked (Premium Only)
        </h1>
        <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
          The BlazeX Signals Android APK with the 14-module Quantum Scanner and
          1-hour background scan worker is protected at the database rule level
          and available exclusively to active Premium & Lifetime VIP members.
        </p>
        <Link
          href="/dashboard/upgrade"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-6 py-3 text-sm font-semibold text-white shadow-blaze-md"
        >
          Upgrade to Unlock APK
        </Link>
      </div>
    );
  }

  let rawReleases: AppRelease[] = [];
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb();
    const snap = await db
      .collection("appReleases")
      .where("is_active", "==", true)
      .get();
    rawReleases = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as AppRelease)
    );
  } else {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value || "";
    if (token) {
      rawReleases = (await firestoreRestListCollection(
        "appReleases",
        token
      )) as unknown as AppRelease[];
    }
  }

  const releases = rawReleases
    .filter(
      (r) =>
        r.is_active && (auth.isAdmin || r.visibility === "premium_only")
    )
    .sort((a, b) =>
      (b.release_date || b.created_at).localeCompare(
        a.release_date || a.created_at
      )
    );

  return <DownloadsClient releases={releases} />;
}
