import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.packages) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();

    if (body.kind === "coupon") {
      const code = String(body.code).toUpperCase().trim();
      const payload = {
        id: code,
        code,
        discount_type: body.discountType,
        discount_value: Number(body.discountValue),
        max_uses: body.maxUses ? Number(body.maxUses) : null,
        current_uses: 0,
        expires_at: body.expiresAt ? new Date(body.expiresAt).toISOString() : null,
        applicable_package_ids: null,
        active: true,
        created_at: nowIso,
        updated_at: nowIso,
      };
      await db.collection("coupons").doc(code).set(payload);
      return NextResponse.json({ ok: true, coupon: payload });
    }

    const slug = body.slug || String(body.name).toLowerCase().replace(/\s+/g, "-");
    const payload = {
      id: slug,
      slug,
      name: body.name,
      price_lkr: Number(body.priceLkr),
      duration_days: body.isLifetime ? null : Number(body.durationDays || 30),
      is_lifetime: Boolean(body.isLifetime),
      badge: body.badge || "",
      description: body.description || "",
      features: Array.isArray(body.features) ? body.features : [],
      active: body.active !== false,
      is_highlighted: Boolean(body.isHighlighted),
      sort_order: Number(body.sortOrder || 99),
      discount_price_lkr: null,
      offer_label: "",
      offer_ends_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    await db.collection("packages").doc(slug).set(payload);

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "package.create",
      entityType: "packages",
      entityId: slug,
      afterData: payload,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, pkg: payload });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.packages) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { kind, id, ...updates } = body;
    const db = getAdminDb();
    const nowIso = new Date().toISOString();

    if (kind === "coupon") {
      await db.collection("coupons").doc(String(id)).update({ ...updates, updated_at: nowIso });
      return NextResponse.json({ ok: true });
    }

    await db.collection("packages").doc(String(id)).update({ ...updates, updated_at: nowIso });

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "package.update",
      entityType: "packages",
      entityId: id,
      afterData: updates,
      ipAddress: getClientIp(request),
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
  if (!auth || !auth.isAdmin || !auth.permissions.packages) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const kind = searchParams.get("kind") || "package";
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await getAdminDb()
    .collection(kind === "coupon" ? "coupons" : "packages")
    .doc(id)
    .delete();

  return NextResponse.json({ ok: true });
}
