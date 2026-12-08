import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { AdminPackagesClient } from "@/components/admin/AdminPackagesClient";
import type { Coupon, PackagePlan } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPackagesPage() {
  await requireAdmin("packages");
  const db = getAdminDb();

  const [pkgSnap, couponSnap] = await Promise.all([
    db.collection("packages").orderBy("sort_order", "asc").get(),
    db.collection("coupons").orderBy("created_at", "desc").get(),
  ]);

  return (
    <AdminPackagesClient
      initialPackages={pkgSnap.docs.map((d) => ({ id: d.id, ...d.data() } as PackagePlan))}
      initialCoupons={couponSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Coupon))}
    />
  );
}
