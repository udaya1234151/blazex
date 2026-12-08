import { NextResponse } from "next/server";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { sendTransactionalEmail } from "@/lib/email";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true, skipped: "Firebase Admin not configured" });
  }

  const db = getAdminDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const sevenDaysMs = 7 * 86_400_000;
  const oneDayMs = 86_400_000;

  // 1. Auto-downgrade expired premium accounts + 7d / 1d reminders
  const premSnap = await db
    .collection("users")
    .where("role", "==", "premium")
    .where("is_lifetime", "==", false)
    .get();

  let downgradedCount = 0;
  let reminded7d = 0;
  let reminded1d = 0;

  for (const doc of premSnap.docs) {
    const u = doc.data();
    if (!u.expiry_date) continue;
    const expMs = new Date(u.expiry_date).getTime();

    if (expMs <= now.getTime()) {
      await doc.ref.update({
        role: "free",
        plan: "free",
        expiry_date: null,
        updated_at: nowIso,
      });

      await db.collection("inbox").add({
        user_id: doc.id,
        announcement_id: null,
        title: "BlazeX Premium Expired",
        body: "Your BlazeX Premium membership expired and reverted to the Free tier. Renew via WhatsApp anytime.",
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: "",
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });

      await sendTransactionalEmail({
        to: u.email,
        subject: "Your BlazeX Premium Access Expired",
        title: "Subscription Expired",
        body: "Your BlazeX Premium access has expired. Renew via WhatsApp (0774337016) to restore Quantum Scanner & Safe A+ alerts.",
      });
      downgradedCount += 1;
    } else if (expMs - now.getTime() <= oneDayMs && !u.reminder_1d_sent_at) {
      await doc.ref.update({ reminder_1d_sent_at: nowIso });
      await db.collection("inbox").add({
        user_id: doc.id,
        announcement_id: null,
        title: "Urgent: Premium Expires Within 24 Hours",
        body: "Your BlazeX Premium membership expires within 24 hours. Renew now via WhatsApp to keep Quantum Scanner active.",
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: "",
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });
      reminded1d += 1;
    } else if (expMs - now.getTime() <= sevenDaysMs && !u.reminder_7d_sent_at) {
      await doc.ref.update({ reminder_7d_sent_at: nowIso });
      await db.collection("inbox").add({
        user_id: doc.id,
        announcement_id: null,
        title: "Premium Expires in 7 Days",
        body: "Your BlazeX Premium membership expires in less than 7 days. Renew early to keep uninterrupted access.",
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: "",
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });
      reminded7d += 1;
    }
  }

  // 2. Publish scheduled signals
  const schedSignals = await db
    .collection("signals")
    .where("status", "==", "scheduled")
    .get();
  for (const doc of schedSignals.docs) {
    const s = doc.data();
    if (s.scheduled_for && s.scheduled_for <= nowIso) {
      await doc.ref.update({ status: "active", published_at: nowIso, updated_at: nowIso });
    }
  }

  // 3. Publish scheduled announcements
  const schedAnns = await db
    .collection("announcements")
    .where("status", "==", "scheduled")
    .get();
  for (const doc of schedAnns.docs) {
    const a = doc.data();
    if (a.scheduled_for && a.scheduled_for <= nowIso) {
      await doc.ref.update({ status: "published", published_at: nowIso, updated_at: nowIso });
    }
  }

  // 4. Revert expired promotional offers
  const pkgs = await db.collection("packages").get();
  for (const doc of pkgs.docs) {
    const p = doc.data();
    if (p.offer_ends_at && p.offer_ends_at <= nowIso) {
      await doc.ref.update({
        discount_price_lkr: null,
        offer_label: "",
        offer_ends_at: null,
        updated_at: nowIso,
      });
    }
  }

  return NextResponse.json({
    ok: true,
    downgradedCount,
    reminded7d,
    reminded1d,
    ranAt: nowIso,
  });
}
