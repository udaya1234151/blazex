import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.releases) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();

    const payload = {
      version: body.version,
      platform: body.platform || "Android APK",
      download_url: body.downloadUrl,
      changelog: body.changelog || "",
      release_date: nowIso,
      is_mandatory: Boolean(body.isMandatory),
      visibility: body.visibility || "premium_only",
      auto_send_on_upgrade: body.autoSendOnUpgrade !== false,
      is_active: true,
      download_count: 0,
      created_by: auth.userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const ref = await db.collection("appReleases").add(payload);
    const release = { id: ref.id, ...payload };

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "release.create",
      entityType: "appReleases",
      entityId: ref.id,
      afterData: release,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, release });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.releases) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, ...updates } = body;
    await getAdminDb()
      .collection("appReleases")
      .doc(String(id))
      .update({ ...updates, updated_at: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
