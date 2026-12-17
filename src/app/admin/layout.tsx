import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { AdminShell, type AdminAlertItem } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAdmin();

  if (!isFirebaseAdminConfigured()) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full glass-card-red rounded-2xl p-8 border border-blaze-500/40 space-y-4">
          <span className="font-mono text-xs uppercase tracking-widest text-blaze-400">
            FIREBASE ADMIN SDK SETUP REQUIRED
          </span>
          <h1 className="font-display text-2xl font-bold">
            Connect Firebase Service Account
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed">
            Privileged Admin operations require <code className="font-mono">FIREBASE_CLIENT_EMAIL</code> and{" "}
            <code className="font-mono">FIREBASE_PRIVATE_KEY</code> in{" "}
            <code className="font-mono">.env.local</code> (from Firebase Console → Project Settings → Service Accounts → Generate new private key).
          </p>
        </div>
      </div>
    );
  }

  const db = getAdminDb();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayIso = todayStart.toISOString();
  const nowIso = new Date().toISOString();
  const sevenDaysAhead = new Date(Date.now() + 7 * 86_400_000).toISOString();
  const last24h = new Date(Date.now() - 86_400_000).toISOString();

  const [freeSnap, usersSnap, sessSnap, pendingReqSnap] = await Promise.all([
    db.collection("signals").where("type", "==", "free").get(),
    db.collection("users").where("role", "==", "premium").get(),
    db.collection("sessions").where("is_failed_attempt", "==", true).get(),
    db.collection("paymentRequests").where("status", "==", "pending").get(),
  ]);

  const freeTodayCount = freeSnap.docs.filter((d) => {
    const pub = d.data().published_at;
    return pub && pub >= todayIso;
  }).length;

  const expiringSoonCount = usersSnap.docs.filter((d) => {
    const u = d.data();
    return (
      !u.is_lifetime &&
      u.expiry_date &&
      u.expiry_date > nowIso &&
      u.expiry_date <= sevenDaysAhead
    );
  }).length;

  const failedLoginCount = sessSnap.docs.filter(
    (d) => (d.data().created_at || "") >= last24h
  ).length;

  const pendingReqCount = pendingReqSnap.size;

  const alerts: AdminAlertItem[] = [];
  if (freeTodayCount < 2) {
    alerts.push({
      id: "missing-free",
      level: "danger",
      title: `Daily free quota: ${freeTodayCount}/2 free signals published today`,
      href: "/admin/signals",
    });
  }
  if (pendingReqCount > 0) {
    alerts.push({
      id: "pending-pay",
      level: "warning",
      title: `${pendingReqCount} pending WhatsApp payment request(s)`,
      href: "/admin/payments",
    });
  }
  if (expiringSoonCount > 0) {
    alerts.push({
      id: "expiring-soon",
      level: "warning",
      title: `${expiringSoonCount} premium account(s) expiring within 7 days`,
      href: "/admin/users",
    });
  }
  if (failedLoginCount >= 5) {
    alerts.push({
      id: "failed-logins",
      level: "danger",
      title: `${failedLoginCount} failed login attempts in last 24h`,
      href: "/admin/security",
    });
  }

  return (
    <AdminShell
      profile={auth.profile}
      permissions={auth.permissions}
      alerts={alerts}
    >
      {children}
    </AdminShell>
  );
}
