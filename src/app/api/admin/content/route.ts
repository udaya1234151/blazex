import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const ip = getClientIp(request);
    const nowIso = new Date().toISOString();

    if (body.target === "site_settings") {
      if (!auth.permissions.settings && !auth.permissions.content) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      await db
        .collection("siteSettings")
        .doc("default")
        .set(
          { id: "default", ...body.settings, updated_at: nowIso },
          { merge: true }
        );

      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "site_settings.update",
        entityType: "siteSettings",
        entityId: "default",
        afterData: body.settings,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.target === "content_blocks") {
      if (!auth.permissions.content) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const publish = Boolean(body.publish);
      const entries = Object.entries(body.content as Record<string, unknown>);
      for (const [key, data] of entries) {
        const ref = db.collection("contentBlocks").doc(key);
        if (publish) {
          await ref.set(
            {
              key,
              draft_data: data,
              published_data: data,
              updated_by: auth.userId,
              updated_at: nowIso,
            },
            { merge: true }
          );
        } else {
          await ref.set(
            {
              key,
              draft_data: data,
              updated_by: auth.userId,
              updated_at: nowIso,
            },
            { merge: true }
          );
        }
      }

      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: publish ? "cms.publish" : "cms.save_draft",
        entityType: "contentBlocks",
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid target" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
