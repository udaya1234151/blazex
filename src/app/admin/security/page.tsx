import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminSecurityClient } from "@/components/admin/AdminSecurityClient";
import type { AuditLog, SessionRecord } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  await requireAdmin("security");
  const db = getAdminDb();

  const [logsSnap, sessSnap] = await Promise.all([
    db.collection("auditLogs").orderBy("created_at", "desc").limit(200).get(),
    db.collection("sessions").orderBy("created_at", "desc").limit(100).get(),
  ]);

  return (
    <AdminSecurityClient
      auditLogs={logsSnap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLog))}
      sessions={sessSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SessionRecord))}
    />
  );
}
