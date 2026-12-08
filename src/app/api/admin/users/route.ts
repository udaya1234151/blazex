import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";
import type { StaffPermissions } from "@/types/database";

async function authorize(moduleKey: keyof StaffPermissions) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions[moduleKey]) return null;
  return auth;
}

export async function POST(request: Request) {
  const auth = await authorize("users");
  if (!auth) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const { email, password, fullName, phone, plan, durationDays, isLifetime } = body;
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const adminAuth = getAdminAuth();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();

    const created = await adminAuth.createUser({
      email,
      password,
      displayName: fullName || "",
      emailVerified: true,
    });

    const role = plan && plan !== "free" ? "premium" : "free";
    const expiryDate =
      role === "premium" && !isLifetime && durationDays
        ? new Date(Date.now() + Number(durationDays) * 86_400_000).toISOString()
        : null;

    await db.collection("users").doc(created.uid).set({
      id: created.uid,
      email: String(email).toLowerCase(),
      full_name: fullName || "",
      phone: phone || "",
      avatar_url: "",
      role,
      plan: plan || "free",
      status: "active",
      expiry_date: expiryDate,
      is_lifetime: Boolean(isLifetime),
      internal_notes: "",
      preferred_language: "en",
      last_login_at: null,
      last_ip: "",
      last_device: "",
      reminder_7d_sent_at: null,
      reminder_1d_sent_at: null,
      deleted_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    });

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "user.manual_create",
      entityType: "users",
      entityId: created.uid,
      afterData: { email, role, plan, isLifetime },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, id: created.uid });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create user" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await authorize("users");
  if (!auth) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const { action, userId, userIds } = body;
    const db = getAdminDb();
    const adminAuth = getAdminAuth();
    const ip = getClientIp(request);
    const nowIso = new Date().toISOString();

    const sendWelcomeIfNeeded = async (targetUserId: string, planLabel: string) => {
      const relSnap = await db
        .collection("appReleases")
        .where("is_active", "==", true)
        .get();
      const releases = relSnap.docs
        .map((d) => d.data())
        .sort((a, b) =>
          String(b.release_date || "").localeCompare(String(a.release_date || ""))
        );
      const latest = releases[0];
      const appUrl = latest?.auto_send_on_upgrade ? String(latest.download_url || "") : "";

      await db.collection("inbox").add({
        user_id: targetUserId,
        announcement_id: null,
        title: `Welcome to BlazeX ${planLabel}!`,
        body: `Your membership has been upgraded to ${planLabel}. All Quantum Scanner signals and Safe A+ alerts are now unlocked.`,
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: appUrl,
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });

      const uSnap = await db.collection("users").doc(targetUserId).get();
      const uEmail = uSnap.data()?.email;
      if (uEmail) {
        await sendTransactionalEmail({
          to: uEmail,
          subject: `BlazeX ${planLabel} Activated`,
          title: `Welcome to BlazeX ${planLabel}`,
          body: `Your BlazeX Signals Premium access is active.${
            appUrl ? `\n\nAndroid APK (${latest?.version}): ${appUrl}` : ""
          }`,
          ctaLabel: "Open Terminal",
          ctaUrl: `${process.env.NEXT_PUBLIC_SITE_URL || ""}/dashboard`,
        });
      }
    };

    if (action === "upgrade") {
      const { planName, durationDays, isLifetime } = body;
      const userRef = db.collection("users").doc(userId);
      const beforeSnap = await userRef.get();
      const before = beforeSnap.data() || {};

      const expiryDate = isLifetime
        ? null
        : new Date(Date.now() + Number(durationDays || 30) * 86_400_000).toISOString();

      await userRef.update({
        role: before.role === "admin" ? "admin" : "premium",
        plan: planName,
        is_lifetime: Boolean(isLifetime),
        expiry_date: expiryDate,
        reminder_7d_sent_at: null,
        reminder_1d_sent_at: null,
        updated_at: nowIso,
      });

      await sendWelcomeIfNeeded(userId, planName);
      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "user.upgrade",
        entityType: "users",
        entityId: userId,
        beforeData: before,
        afterData: { planName, isLifetime, expiryDate },
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "extend_days") {
      const days = Number(body.days || 7);
      const userRef = db.collection("users").doc(userId);
      const before = (await userRef.get()).data() || {};
      const baseMs =
        before.expiry_date && new Date(before.expiry_date).getTime() > Date.now()
          ? new Date(before.expiry_date).getTime()
          : Date.now();
      const nextExpiry = new Date(baseMs + days * 86_400_000).toISOString();

      await userRef.update({
        role: before.role === "admin" ? "admin" : "premium",
        expiry_date: nextExpiry,
        is_lifetime: false,
        updated_at: nowIso,
      });

      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "user.extend_days",
        entityType: "users",
        entityId: userId,
        beforeData: { expiry_date: before.expiry_date },
        afterData: { expiry_date: nextExpiry, days },
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "downgrade") {
      await db.collection("users").doc(userId).update({
        role: "free",
        plan: "free",
        is_lifetime: false,
        expiry_date: null,
        updated_at: nowIso,
      });
      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "user.downgrade",
        entityType: "users",
        entityId: userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "status") {
      const status = body.status;
      await db.collection("users").doc(userId).update({
        status,
        deleted_at: status === "deleted" ? nowIso : null,
        updated_at: nowIso,
      });
      if (status === "suspended" || status === "banned" || status === "deleted") {
        await adminAuth.revokeRefreshTokens(userId).catch(() => {});
      }
      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: `user.status_${status}`,
        entityType: "users",
        entityId: userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "change_role") {
      await db.collection("users").doc(userId).update({
        role: body.role,
        updated_at: nowIso,
      });
      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "user.change_role",
        entityType: "users",
        entityId: userId,
        afterData: { role: body.role },
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_notes") {
      await db.collection("users").doc(userId).update({
        internal_notes: body.notes || "",
        updated_at: nowIso,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "force_logout") {
      await adminAuth.revokeRefreshTokens(userId);
      const sessSnap = await db
        .collection("sessions")
        .where("user_id", "==", userId)
        .get();
      const batch = db.batch();
      sessSnap.docs.forEach((d) => batch.update(d.ref, { revoked: true }));
      await batch.commit();

      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "user.force_logout",
        entityType: "users",
        entityId: userId,
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "reset_password") {
      const uSnap = await db.collection("users").doc(userId).get();
      const email = uSnap.data()?.email;
      if (email) {
        const link = await adminAuth.generatePasswordResetLink(email);
        await sendTransactionalEmail({
          to: email,
          subject: "BlazeX Signals Password Reset",
          title: "Reset Your Terminal Password",
          body: "An administrator initiated a password reset for your account. Click below to set a new password.",
          ctaLabel: "Reset Password",
          ctaUrl: link,
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "bulk_upgrade" && Array.isArray(userIds)) {
      const { planName, durationDays, isLifetime } = body;
      const expiryDate = isLifetime
        ? null
        : new Date(Date.now() + Number(durationDays || 30) * 86_400_000).toISOString();

      for (const uid of userIds as string[]) {
        const ref = db.collection("users").doc(uid);
        const snap = await ref.get();
        if (snap.exists && snap.data()?.role !== "admin") {
          await ref.update({
            role: "premium",
            plan: planName,
            is_lifetime: Boolean(isLifetime),
            expiry_date: expiryDate,
            updated_at: nowIso,
          });
        }
      }

      await logAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: "user.bulk_upgrade",
        entityType: "users",
        afterData: { count: userIds.length, planName },
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true });
    }

    if (action === "bulk_message" && Array.isArray(userIds)) {
      const batch = db.batch();
      for (const uid of userIds as string[]) {
        const ref = db.collection("inbox").doc();
        batch.set(ref, {
          user_id: uid,
          announcement_id: null,
          title: body.title || "Message from BlazeX Admin",
          body: body.message || "",
          image_url: "",
          button_label: "",
          button_url: "",
          app_download_url: "",
          is_read: false,
          read_at: null,
          created_at: nowIso,
        });
      }
      await batch.commit();
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
