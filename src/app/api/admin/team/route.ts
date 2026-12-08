import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.team) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();

    const userSnap = await db
      .collection("users")
      .where("email", "==", String(body.email).toLowerCase().trim())
      .limit(1)
      .get();

    if (userSnap.empty) {
      return NextResponse.json(
        { error: "User must register an account first before adding as staff." },
        { status: 404 }
      );
    }

    const userDoc = userSnap.docs[0];
    await userDoc.ref.update({ role: "admin", updated_at: nowIso });

    const staffPayload = {
      id: userDoc.id,
      user_id: userDoc.id,
      staff_role: body.staffRole || "support",
      permissions: body.permissions,
      active: true,
      invited_by: auth.userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    await db.collection("staff").doc(userDoc.id).set(staffPayload);

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "staff.assign",
      entityType: "staff",
      entityId: userDoc.id,
      afterData: { email: body.email, staffRole: body.staffRole },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, staff: staffPayload });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.team) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, staffRole, permissions, active } = body;
    await getAdminDb().collection("staff").doc(String(id)).update({
      staff_role: staffRole,
      permissions,
      active,
      updated_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.team) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const userId = searchParams.get("userId");
  if (!id || !userId) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  }

  const db = getAdminDb();
  await db.collection("staff").doc(id).delete();
  await db
    .collection("users")
    .doc(userId)
    .update({ role: "free", updated_at: new Date().toISOString() });

  return NextResponse.json({ ok: true });
}
