import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin("settings");
  const settings = await getSiteSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
