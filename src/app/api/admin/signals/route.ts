import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.signals) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();
    const isScheduled =
      body.scheduledFor && new Date(body.scheduledFor).getTime() > Date.now();

    const docPayload = {
      type: body.type,
      pair: String(body.pair).toUpperCase().trim(),
      direction: body.direction,
      entry_price: Number(body.entryPrice),
      tp1: Number(body.tp1),
      tp2: body.tp2 ? Number(body.tp2) : 0,
      tp3: body.tp3 ? Number(body.tp3) : 0,
      sl: Number(body.sl),
      leverage: body.leverage || "10x Isolated",
      conviction_score: Number(body.convictionScore ?? 18),
      win_rate: body.winRate ? Number(body.winRate) : 0,
      ai_generated: Boolean(body.aiGenerated),
      confirmations: Array.isArray(body.confirmations) ? body.confirmations : [],
      grade: body.grade || "A+",
      safe_a_plus: Boolean(body.safeAPlus),
      risk_level: body.riskLevel || "Medium",
      status: isScheduled ? "scheduled" : body.status || "active",
      pnl_percent: Number(body.pnlPercent ?? 0),
      chart_image_url: body.chartImageUrl || "",
      notes: body.notes || "",
      pinned: Boolean(body.pinned),
      archived: false,
      scheduled_for: isScheduled ? new Date(body.scheduledFor).toISOString() : null,
      published_at: isScheduled ? null : nowIso,
      created_by: auth.userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const ref = await db.collection("signals").add(docPayload);
    const signal = { id: ref.id, ...docPayload };

    if (body.notifyPremium && !isScheduled) {
      const premSnap = await db
        .collection("users")
        .where("status", "==", "active")
        .get();
      const batch = db.batch();
      premSnap.docs.forEach((u) => {
        const role = u.data().role;
        if (role === "premium" || role === "admin") {
          const msgRef = db.collection("inbox").doc();
          batch.set(msgRef, {
            user_id: u.id,
            announcement_id: null,
            title: `${signal.safe_a_plus ? "🔥 SAFE A+ " : ""}${signal.pair} ${
              signal.direction
            } Signal Published`,
            body: `Entry: $${signal.entry_price} | TP1: $${signal.tp1} | SL: $${signal.sl} | Conviction: ${signal.conviction_score}/20 (${signal.grade})`,
            image_url: "",
            button_label: "",
            button_url: "",
            app_download_url: "",
            is_read: false,
            read_at: null,
            created_at: nowIso,
          });
        }
      });
      await batch.commit();
    }

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "signal.create",
      entityType: "signals",
      entityId: ref.id,
      afterData: signal,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, signal });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create signal" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.signals) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, ...updates } = body;
    const db = getAdminDb();
    const ref = db.collection("signals").doc(String(id));
    const before = (await ref.get()).data() || null;

    const patch = { ...updates, updated_at: new Date().toISOString() };
    await ref.update(patch);
    const updated = { id, ...(await ref.get()).data() };

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "signal.update",
      entityType: "signals",
      entityId: id,
      beforeData: before,
      afterData: updated,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, signal: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update signal" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.signals) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const db = getAdminDb();
  const ref = db.collection("signals").doc(id);
  const before = (await ref.get()).data() || null;
  await ref.delete();

  await logAuditEvent({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: "signal.delete",
    entityType: "signals",
    entityId: id,
    beforeData: before,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true });
}
