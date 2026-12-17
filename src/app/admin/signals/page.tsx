import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminSignalsClient } from "@/components/admin/AdminSignalsClient";
import type { Signal } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminSignalsPage() {
  await requireAdmin("signals");
  const db = getAdminDb();

  const snap = await db
    .collection("signals")
    .orderBy("created_at", "desc")
    .limit(200)
    .get();

  const signals = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Signal));
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const freeTodayCount = signals.filter(
    (s) =>
      s.type === "free" &&
      s.published_at &&
      s.published_at >= todayStart.toISOString()
  ).length;

  return (
    <AdminSignalsClient
      initialSignals={signals}
      hasFreeToday={freeTodayCount >= 2}
      freeTodayCount={freeTodayCount}
    />
  );
}
