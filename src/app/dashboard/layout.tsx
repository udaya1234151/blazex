import React from "react";
import { cookies } from "next/headers";
import { requireMember } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import { firestoreRestListCollection } from "@/lib/firebase/token-verifier";
import { getSiteSettings } from "@/lib/data";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireMember();
  const settings = await getSiteSettings();

  let unreadCount = 0;
  let pinnedAnn: { title: string; body: string } | null = null;

  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb();
    const [unreadSnap, pinnedSnap] = await Promise.all([
      db
        .collection("inbox")
        .where("user_id", "==", auth.userId)
        .where("is_read", "==", false)
        .get(),
      db
        .collection("announcements")
        .where("status", "==", "published")
        .where("pinned_banner", "==", true)
        .get(),
    ]);

    unreadCount = unreadSnap.size;
    const pinnedList = pinnedSnap.docs
      .map((d) => d.data())
      .sort((a, b) =>
        String(b.published_at || b.created_at).localeCompare(
          String(a.published_at || a.created_at)
        )
      );
    if (pinnedList[0]) {
      pinnedAnn = {
        title: String(pinnedList[0].title),
        body: String(pinnedList[0].body),
      };
    }
  } else {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value || "";
    if (token) {
      const [inboxDocs, annDocs] = await Promise.all([
        firestoreRestListCollection("inbox", token),
        firestoreRestListCollection("announcements", token),
      ]);
      unreadCount = inboxDocs.filter(
        (m) => m.user_id === auth.userId && m.is_read === false
      ).length;
      const pinned = annDocs
        .filter((a) => a.status === "published" && a.pinned_banner === true)
        .sort((a, b) =>
          String(b.published_at || b.created_at || "").localeCompare(
            String(a.published_at || a.created_at || "")
          )
        )[0];
      if (pinned) {
        pinnedAnn = { title: String(pinned.title), body: String(pinned.body) };
      }
    }
  }

  return (
    <DashboardShell
      profile={auth.profile}
      isAdmin={auth.isAdmin}
      isPremiumActive={auth.isPremiumActive}
      unreadCount={unreadCount}
      pinnedBanner={pinnedAnn}
      settings={settings}
    >
      {children}
    </DashboardShell>
  );
}
