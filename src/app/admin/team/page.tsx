import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminTeamClient } from "@/components/admin/AdminTeamClient";
import type { StaffMember, UserProfile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  await requireAdmin("team");
  const db = getAdminDb();
  const snap = await db
    .collection("staff")
    .orderBy("created_at", "desc")
    .get();

  const staffList: StaffMember[] = [];
  for (const doc of snap.docs) {
    const data = doc.data();
    const userSnap = await db.collection("users").doc(String(data.user_id)).get();
    const u = userSnap.data();
    staffList.push({
      id: doc.id,
      ...data,
      user: u
        ? ({
            id: userSnap.id,
            email: u.email,
            full_name: u.full_name,
            role: u.role,
          } as Pick<UserProfile, "id" | "email" | "full_name" | "role">)
        : undefined,
    } as StaffMember);
  }

  return <AdminTeamClient initialStaff={staffList} />;
}
