import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminReleasesClient } from "@/components/admin/AdminReleasesClient";
import type { AppRelease } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminReleasesPage() {
  await requireAdmin("releases");
  const db = getAdminDb();

  const [relSnap, dlSnap] = await Promise.all([
    db.collection("appReleases").orderBy("release_date", "desc").get(),
    db
      .collection("appDownloads")
      .orderBy("downloaded_at", "desc")
      .limit(200)
      .get(),
  ]);

  return (
    <AdminReleasesClient
      initialReleases={relSnap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as AppRelease)
      )}
      downloadHistory={dlSnap.docs.map((d) => {
        const row = d.data();
        return {
          id: d.id,
          release_id: String(row.release_id || ""),
          user_id: String(row.user_id || ""),
          downloaded_at: String(row.downloaded_at || ""),
        };
      })}
    />
  );
}
