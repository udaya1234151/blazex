import React from "react";
import { cookies } from "next/headers";
import { requireMember } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import { firestoreRestListCollection } from "@/lib/firebase/token-verifier";
import { ProfileClient } from "@/components/dashboard/ProfileClient";
import type { SessionRecord } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const auth = await requireMember();

  let rawSessions: SessionRecord[] = [];
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb();
    const snap = await db
      .collection("sessions")
      .where("user_id", "==", auth.userId)
      .get();
    rawSessions = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as SessionRecord)
    );
  } else {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value || "";
    if (token) {
      const docs = await firestoreRestListCollection("sessions", token);
      rawSessions = (docs as unknown as SessionRecord[]).filter(
        (s) => s.user_id === auth.userId
      );
    }
  }

  const sessions = rawSessions
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 8);

  return <ProfileClient profile={auth.profile} sessions={sessions} />;
}
