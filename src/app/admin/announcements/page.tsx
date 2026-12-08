import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminAnnouncementsClient } from "@/components/admin/AdminAnnouncementsClient";
import type { Announcement, UserProfile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  await requireAdmin("announcements");
  const db = getAdminDb();

  const [annSnap, inboxSnap, usersSnap] = await Promise.all([
    db.collection("announcements").orderBy("created_at", "desc").limit(50).get(),
    db.collection("inbox").get(),
    db.collection("users").where("status", "==", "active").limit(300).get(),
  ]);

  const readStats: Record<string, { total: number; read: number }> = {};
  for (const doc of inboxSnap.docs) {
    const row = doc.data();
    if (!row.announcement_id) continue;
    const aid = String(row.announcement_id);
    if (!readStats[aid]) readStats[aid] = { total: 0, read: 0 };
    readStats[aid].total += 1;
    if (row.is_read) readStats[aid].read += 1;
  }

  return (
    <AdminAnnouncementsClient
      initialAnnouncements={annSnap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as Announcement)
      )}
      readStats={readStats}
      users={usersSnap.docs.map((d) => {
        const u = d.data();
        return {
          id: d.id,
          email: String(u.email || ""),
          full_name: String(u.full_name || ""),
        } as Pick<UserProfile, "id" | "email" | "full_name">;
      })}
    />
  );
}
