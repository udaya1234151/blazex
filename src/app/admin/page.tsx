import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin("dashboard");
  const db = getAdminDb();

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000).toISOString();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const sevenDaysAhead = new Date(now.getTime() + 7 * 86_400_000).toISOString();
  const last24h = new Date(now.getTime() - 86_400_000).toISOString();

  const [usersSnap, paymentsSnap, signalsSnap, logsSnap, sessSnap] =
    await Promise.all([
      db.collection("users").get(),
      db.collection("payments").get(),
      db.collection("signals").get(),
      db.collection("auditLogs").orderBy("created_at", "desc").limit(15).get(),
      db.collection("sessions").where("is_failed_attempt", "==", true).get(),
    ]);

  const userList = usersSnap.docs.map((d) => d.data());
  const paymentList = paymentsSnap.docs
    .map((d) => d.data())
    .filter((p) => p.status === "confirmed");
  const signalList = signalsSnap.docs.map((d) => d.data());

  const totalUsers = userList.length;
  const newToday = userList.filter(
    (u) => (u.created_at || "") >= todayStart.toISOString()
  ).length;
  const newWeek = userList.filter((u) => (u.created_at || "") >= weekAgo).length;
  const newMonth = userList.filter(
    (u) => (u.created_at || "") >= monthStart
  ).length;
  const freeUsers = userList.filter((u) => u.role === "free").length;
  const premiumUsers = userList.filter((u) => u.role === "premium").length;
  const lifetimeMembers = userList.filter((u) => u.is_lifetime).length;
  const expiring7d = userList.filter(
    (u) =>
      u.role === "premium" &&
      !u.is_lifetime &&
      u.expiry_date &&
      u.expiry_date > now.toISOString() &&
      u.expiry_date <= sevenDaysAhead
  ).length;

  const totalRevenueLkr = paymentList.reduce(
    (acc, p) => acc + Number(p.amount_lkr || 0),
    0
  );
  const revenueThisMonthLkr = paymentList
    .filter((p) => (p.paid_at || "") >= monthStart)
    .reduce((acc, p) => acc + Number(p.amount_lkr || 0), 0);

  const conversionRate =
    totalUsers > 0 ? Math.round((premiumUsers / totalUsers) * 100) : 0;

  const hasFreeSignalToday = signalList.some(
    (s) =>
      s.type === "free" &&
      s.published_at &&
      s.published_at >= todayStart.toISOString()
  );

  const failedLogins24h = sessSnap.docs.filter(
    (d) => (d.data().created_at || "") >= last24h
  ).length;

  const months: Array<{
    month: string;
    users: number;
    revenue: number;
    winRate: number;
  }> = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextD = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const label = d.toLocaleString("en-US", { month: "short" });

    const mUsers = userList.filter(
      (u) =>
        (u.created_at || "") >= d.toISOString() &&
        (u.created_at || "") < nextD.toISOString()
    ).length;

    const mRev = paymentList
      .filter(
        (p) =>
          (p.paid_at || "") >= d.toISOString() &&
          (p.paid_at || "") < nextD.toISOString()
      )
      .reduce((acc, p) => acc + Number(p.amount_lkr || 0), 0);

    const mSignals = signalList.filter(
      (s) =>
        (s.created_at || "") >= d.toISOString() &&
        (s.created_at || "") < nextD.toISOString() &&
        ["tp1_hit", "tp2_hit", "tp3_hit", "sl_hit"].includes(s.status)
    );
    const mWins = mSignals.filter((s) => s.status !== "sl_hit").length;
    const winRate =
      mSignals.length > 0 ? Math.round((mWins / mSignals.length) * 100) : 85;

    months.push({ month: label, users: mUsers, revenue: mRev, winRate });
  }

  const planMap = new Map<string, number>();
  for (const u of userList) {
    const key = u.is_lifetime ? "Lifetime VIP" : u.plan || "free";
    planMap.set(key, (planMap.get(key) || 0) + 1);
  }
  const planDistribution = Array.from(planMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  const activity = logsSnap.docs.map((d) => {
    const l = d.data();
    return {
      id: d.id,
      action: String(l.action || ""),
      actor: String(l.actor_email || ""),
      detail: `${l.actor_email} · ${l.entity_type}`,
      time: String(l.created_at || ""),
    };
  });

  return (
    <AdminDashboardClient
      kpis={{
        totalUsers,
        newToday,
        newWeek,
        newMonth,
        freeUsers,
        premiumUsers,
        expiring7d,
        lifetimeMembers,
        totalRevenueLkr,
        revenueThisMonthLkr,
        conversionRate,
        hasFreeSignalToday,
        failedLogins24h,
      }}
      charts={{
        monthlySeries: months,
        planDistribution,
      }}
      activity={activity}
    />
  );
}
