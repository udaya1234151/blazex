import React from "react";
import { requireAdmin } from "@/lib/auth";
import { getLandingContent, getSiteSettings } from "@/lib/data";
import { AdminContentClient } from "@/components/admin/AdminContentClient";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  await requireAdmin("content");
  const [content, settings] = await Promise.all([
    getLandingContent(true),
    getSiteSettings(),
  ]);

  return (
    <AdminContentClient
      initialContent={content}
      initialSettings={settings}
    />
  );
}
