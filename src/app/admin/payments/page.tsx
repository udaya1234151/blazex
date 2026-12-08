import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminPaymentsClient } from "@/components/admin/AdminPaymentsClient";
import type { Payment, PaymentRequest } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  await requireAdmin("payments");
  const db = getAdminDb();

  const [paySnap, reqSnap] = await Promise.all([
    db.collection("payments").orderBy("paid_at", "desc").get(),
    db.collection("paymentRequests").orderBy("created_at", "desc").get(),
  ]);

  return (
    <AdminPaymentsClient
      initialPayments={paySnap.docs.map((d) => ({ id: d.id, ...d.data() } as Payment))}
      initialRequests={reqSnap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as PaymentRequest)
      )}
    />
  );
}
