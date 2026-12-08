import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminSupportClient } from "@/components/admin/AdminSupportClient";
import type { SupportTicket } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  await requireAdmin("support");
  const db = getAdminDb();
  const snap = await db
    .collection("supportTickets")
    .orderBy("created_at", "desc")
    .get();

  return (
    <AdminSupportClient
      initialTickets={snap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as SupportTicket)
      )}
    />
  );
}
