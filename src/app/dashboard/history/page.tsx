import React from "react";
import { cookies } from "next/headers";
import { requireMember } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import { firestoreRestListCollection } from "@/lib/firebase/token-verifier";
import { SignalCard } from "@/components/signals/SignalCard";
import type { Signal } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const auth = await requireMember();
  const nowIso = new Date().toISOString();
  const sevenDaysAgo = new Date(
    Date.now() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  let rawSignals: Signal[] = [];
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb();
    const snap = await db
      .collection("signals")
      .where("archived", "==", false)
      .get();
    rawSignals = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Signal));
  } else {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value || "";
    if (token) {
      rawSignals = (await firestoreRestListCollection(
        "signals",
        token
      )) as unknown as Signal[];
    }
  }

  const list = rawSignals
    .filter((s) => {
      const pub = s.published_at || s.created_at;
      if (s.archived || s.status === "scheduled" || pub > nowIso) return false;
      if (!auth.isPremiumActive) {
        return s.type === "free" && pub >= sevenDaysAgo;
      }
      return true;
    })
    .sort((a, b) =>
      (b.published_at || b.created_at).localeCompare(
        a.published_at || a.created_at
      )
    );

  const signals = auth.isPremiumActive ? list.slice(0, 100) : list.slice(0, 14);

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          SIGNAL ARCHIVE
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          {auth.isPremiumActive
            ? "Complete Signal History"
            : "Last 7 Days Free Signals"}
        </h1>
      </div>

      {signals.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-zinc-400">
          No historical signals found for your tier yet.
        </div>
      ) : (
        <div className="space-y-4">
          {signals.map((sig) => (
            <SignalCard key={sig.id} signal={sig} />
          ))}
        </div>
      )}
    </div>
  );
}
