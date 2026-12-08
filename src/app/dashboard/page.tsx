import React from "react";
import { cookies } from "next/headers";
import { requireMember } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import { firestoreRestListCollection } from "@/lib/firebase/token-verifier";
import { getActivePackages } from "@/lib/data";
import { MemberHomeClient } from "@/components/dashboard/MemberHomeClient";
import type { Signal } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const auth = await requireMember();
  const packages = await getActivePackages();
  const nowIso = new Date().toISOString();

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
      const docs = await firestoreRestListCollection("signals", token);
      rawSignals = docs as unknown as Signal[];
    }
  }

  const allPublished = rawSignals
    .filter(
      (s) =>
        !s.archived &&
        s.status !== "scheduled" &&
        (!s.published_at || s.published_at <= nowIso) &&
        (auth.isPremiumActive || s.type === "free")
    )
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.published_at || b.created_at).localeCompare(
        a.published_at || a.created_at
      );
    });

  const initialSignals = auth.isPremiumActive
    ? allPublished.slice(0, 60)
    : allPublished.slice(0, 1);

  return (
    <MemberHomeClient
      isPremiumActive={auth.isPremiumActive}
      initialSignals={initialSignals}
      packages={packages}
    />
  );
}
