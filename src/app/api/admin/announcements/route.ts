import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.announcements) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const db = getAdminDb();
    const nowIso = new Date().toISOString();
    const status = body.status || "published";
    const isScheduled = status === "scheduled" && body.scheduledFor;

    const payload = {
      title: body.title,
      body: body.body,
      image_url: body.imageUrl || "",
      button_label: body.buttonLabel || "",
      button_url: body.buttonUrl || "",
      include_app_link: Boolean(body.includeAppLink),
      audience_type: body.audienceType || "all_premium",
      audience_filter: body.audienceFilter || {},
      delivery_in_app: body.deliveryInApp !== false,
      delivery_email: Boolean(body.deliveryEmail),
      pinned_banner: Boolean(body.pinnedBanner),
      status,
      scheduled_for: isScheduled ? new Date(body.scheduledFor).toISOString() : null,
      published_at: status === "published" ? nowIso : null,
      created_by: auth.userId,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const ref = await db.collection("announcements").add(payload);
    const announcement = { id: ref.id, ...payload };

    if (status === "published") {
      let appUrl = "";
      if (body.includeAppLink) {
        const relSnap = await db
          .collection("appReleases")
          .where("is_active", "==", true)
          .get();
        const latest = relSnap.docs
          .map((d) => d.data())
          .sort((a, b) =>
            String(b.release_date || "").localeCompare(String(a.release_date || ""))
          )[0];
        appUrl = String(latest?.download_url || "");
      }

      const usersSnap = await db
        .collection("users")
        .where("status", "==", "active")
        .get();

      const recipients = usersSnap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Record<string, unknown>))
        .filter((u) => {
          if (body.audienceType === "all_premium") {
            return u.role === "premium" || u.role === "admin";
          }
          if (body.audienceType === "all_free") return u.role === "free";
          if (body.audienceType === "plan") {
            return u.plan === body.audienceFilter?.plan;
          }
          if (
            (body.audienceType === "selected_users" ||
              body.audienceType === "single_user") &&
            Array.isArray(body.audienceFilter?.userIds)
          ) {
            return body.audienceFilter.userIds.includes(u.id);
          }
          return true;
        });

      if (recipients.length > 0 && body.deliveryInApp !== false) {
        const batch = db.batch();
        recipients.forEach((r) => {
          const msgRef = db.collection("inbox").doc();
          batch.set(msgRef, {
            user_id: r.id,
            announcement_id: ref.id,
            title: announcement.title,
            body: announcement.body,
            image_url: announcement.image_url,
            button_label: announcement.button_label,
            button_url: announcement.button_url,
            app_download_url: appUrl,
            is_read: false,
            read_at: null,
            created_at: nowIso,
          });
        });
        await batch.commit();
      }

      if (recipients.length > 0 && body.deliveryEmail) {
        for (const r of recipients.slice(0, 50)) {
          await sendTransactionalEmail({
            to: String(r.email || ""),
            subject: announcement.title,
            title: announcement.title,
            body: announcement.body,
            ctaLabel: announcement.button_label || undefined,
            ctaUrl: announcement.button_url || undefined,
          });
        }
      }
    }

    await logAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: "announcement.create",
      entityType: "announcements",
      entityId: ref.id,
      afterData: { title: announcement.title, status },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, announcement });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.announcements) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, action, ...updates } = body;
    const db = getAdminDb();

    if (action === "recall") {
      await db.collection("announcements").doc(String(id)).update({
        status: "recalled",
        pinned_banner: false,
        updated_at: new Date().toISOString(),
      });
      const inboxSnap = await db
        .collection("inbox")
        .where("announcement_id", "==", id)
        .get();
      const batch = db.batch();
      inboxSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      return NextResponse.json({ ok: true });
    }

    await db
      .collection("announcements")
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
