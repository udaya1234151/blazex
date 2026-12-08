import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";
import type { Payment, SessionRecord, UserProfile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requireAdmin("users");
  const db = getAdminDb();

  const [usersSnap, paymentsSnap, sessionsSnap] = await Promise.all([
    db.collection("users").orderBy("created_at", "desc").get(),
    db.collection("payments").orderBy("paid_at", "desc").limit(200).get(),
    db.collection("sessions").orderBy("created_at", "desc").limit(200).get(),
  ]);

  return (
    <AdminUsersClient
      initialUsers={usersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as UserProfile))}
      payments={paymentsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Payment))}
      sessions={sessionsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SessionRecord))}
    />
  );
}
