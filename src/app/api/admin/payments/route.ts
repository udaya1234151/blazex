import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.payments) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();
    const email = String(body.userEmail).toLowerCase();

    const userSnap = await db
      .collection("users")
      .where("email", "==", email)
      .limit(1)
      .get();

    const matchedUser = userSnap.empty ? null : userSnap.docs[0];

    const payload = {
      user_id: matchedUser ? matchedUser.id : null,
      user_email: email,
      user_name: body.userName || matchedUser?.data().full_name || "",
      package_id: body.packageId || null,
      package_name: body.packageName,
      amount_lkr: Number(body.amountLkr),
      coupon_code: body.couponCode || "",
      discount_lkr: Number(body.discountLkr || 0),
      method: body.method || "WhatsApp",
      receipt_url: body.receiptUrl || "",
      status: body.status || "confirmed",
      notes: body.notes || "",
      paid_at: nowIso,
      confirmed_by: auth.userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const ref = await db.collection("payments").add(payload);
    const payment = { id: ref.id, ...payload };

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "payment.manual_log",
      entityType: "payments",
      entityId: ref.id,
      afterData: payment,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, payment });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.payments) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, id } = body;
    const db = getAdminDb();
    const ip = getClientIp(request);
    const nowIso = new Date().toISOString();

    if (action === "confirm_request") {
      const reqRef = db.collection("paymentRequests").doc(String(id));
      const reqSnap = await reqRef.get();
      if (!reqSnap.exists) {
        return NextResponse.json({ error: "Request not found" }, { status: 404 });
      }
      const reqRow = reqSnap.data()!;

      // Resolve package duration
      let pkgData: Record<string, unknown> | null = null;
      if (reqRow.package_id) {
        const pSnap = await db
          .collection("packages")
          .doc(String(reqRow.package_id))
          .get();
        if (pSnap.exists) pkgData = pSnap.data()!;
      } else {
        const pSnap = await db
          .collection("packages")
          .where("name", "==", reqRow.package_name)
          .limit(1)
          .get();
        if (!pSnap.empty) pkgData = pSnap.docs[0].data();
      }

      const isLifetime = pkgData
        ? Boolean(pkgData.is_lifetime)
        : String(reqRow.package_name).toLowerCase().includes("lifetime");
      const durationDays =
        Number(pkgData?.duration_days) ||
        (String(reqRow.package_name).includes("3") ? 90 : 30);
      const expiryDate = isLifetime
        ? null
        : new Date(Date.now() + durationDays * 86_400_000).toISOString();

      let targetUserId = reqRow.user_id as string | null;
      if (!targetUserId) {
        const uSnap = await db
          .collection("users")
          .where("email", "==", String(reqRow.user_email).toLowerCase())
          .limit(1)
          .get();
        targetUserId = uSnap.empty ? null : uSnap.docs[0].id;
      }

      await reqRef.update({
        status: "confirmed",
        resolved_by: auth.userId,
        resolved_at: nowIso,
      });

      await db.collection("payments").add({
        user_id: targetUserId,
        user_email: reqRow.user_email,
        user_name: reqRow.user_name || "",
        package_id: reqRow.package_id || null,
        package_name: reqRow.package_name,
        amount_lkr: reqRow.amount_lkr,
        coupon_code: reqRow.coupon_code || "",
        discount_lkr: 0,
        method: "WhatsApp",
        receipt_url: "",
        status: "confirmed",
        notes: `Confirmed from WhatsApp Request #${String(id).slice(0, 8)}`,
        paid_at: nowIso,
        confirmed_by: auth.userId,
        created_at: nowIso,
        updated_at: nowIso,
      });

      if (reqRow.coupon_code) {
        const cSnap = await db
          .collection("coupons")
          .where("code", "==", reqRow.coupon_code)
          .limit(1)
          .get();
        if (!cSnap.empty) {
          await cSnap.docs[0].ref.update({
            current_uses: FieldValue.increment(1),
          });
        }
      }

      if (targetUserId) {
        const uRef = db.collection("users").doc(targetUserId);
        const uSnap = await uRef.get();
        const currentRole = uSnap.data()?.role;

        await uRef.update({
          role: currentRole === "admin" ? "admin" : "premium",
          plan: reqRow.package_name,
          is_lifetime: isLifetime,
          expiry_date: expiryDate,
          updated_at: nowIso,
        });

        const relSnap = await db
          .collection("appReleases")
          .where("is_active", "==", true)
          .get();
        const latest = relSnap.docs
          .map((d) => d.data())
          .sort((a, b) =>
            String(b.release_date || "").localeCompare(String(a.release_date || ""))
          )[0];
        const appUrl = latest?.auto_send_on_upgrade
          ? String(latest.download_url || "")
          : "";

        await db.collection("inbox").add({
          user_id: targetUserId,
          announcement_id: null,
          title: `Payment Confirmed — ${reqRow.package_name} Active!`,
          body: `Thank you! Your payment of LKR ${Number(
            reqRow.amount_lkr
          ).toLocaleString()} has been verified. Your Premium terminal is now unlocked.`,
          image_url: "",
          button_label: "",
          button_url: "",
          app_download_url: appUrl,
          is_read: false,
          read_at: null,
          created_at: nowIso,
        });

        await sendTransactionalEmail({
          to: reqRow.user_email,
          subject: `BlazeX Premium Confirmed (${reqRow.package_name})`,
          title: `Welcome to BlazeX ${reqRow.package_name}`,
          body: `Your payment of LKR ${Number(
            reqRow.amount_lkr
          ).toLocaleString()} is confirmed and your Premium access is active.`,
          ctaLabel: "Open Dashboard",
          ctaUrl: `${process.env.NEXT_PUBLIC_SITE_URL || ""}/dashboard`,
        });
      }

      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "payment_request.confirm_and_upgrade",
        entityType: "paymentRequests",
        entityId: id,
        afterData: { userEmail: reqRow.user_email, package: reqRow.package_name },
        ipAddress: ip,
      });

      return NextResponse.json({ ok: true });
    }

    if (action === "reject_request") {
      await db.collection("paymentRequests").doc(String(id)).update({
        status: "rejected",
        resolved_by: auth.userId,
        resolved_at: nowIso,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "refund_payment") {
      await db
        .collection("payments")
        .doc(String(id))
        .update({ status: "refunded", updated_at: nowIso });
      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "payment.refund",
        entityType: "payments",
        entityId: id,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}
