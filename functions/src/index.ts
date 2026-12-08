import * as admin from "firebase-admin";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as functionsV1 from "firebase-functions/v1";

admin.initializeApp();
const db = admin.firestore();

/**
 * Automatically creates a 'free' Firestore profile whenever a new Firebase Auth user registers.
 */
export const onAuthUserCreated = functionsV1.auth.user().onCreate(async (user) => {
  const nowIso = new Date().toISOString();
  const userRef = db.collection("users").doc(user.uid);
  const snap = await userRef.get();
  if (snap.exists) return;

  await userRef.set({
    id: user.uid,
    email: (user.email || "").toLowerCase(),
    full_name: user.displayName || "",
    phone: user.phoneNumber || "",
    avatar_url: user.photoURL || "",
    role: "free",
    plan: "free",
    status: "active",
    expiry_date: null,
    is_lifetime: false,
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
});

/**
 * Hourly scheduled worker:
 * 1. Auto-downgrade expired premium users & notify them
 * 2. Send 7d & 1d renewal reminders
 * 3. Publish scheduled signals & announcements
 * 4. Revert expired promotional package offers
 */
export const dailyMaintenance = onSchedule("every 60 minutes", async () => {
  const now = new Date();
  const nowIso = now.toISOString();

  // 1. Expired premium users
  const premSnap = await db
    .collection("users")
    .where("role", "==", "premium")
    .where("is_lifetime", "==", false)
    .get();

  const sevenDaysMs = 7 * 86_400_000;
  const oneDayMs = 86_400_000;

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
        body: "Your BlazeX Premium membership expired and reverted to Free tier. Renew via WhatsApp anytime.",
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: "",
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });
    } else if (expMs - now.getTime() <= oneDayMs && !u.reminder_1d_sent_at) {
      await doc.ref.update({ reminder_1d_sent_at: nowIso });
      await db.collection("inbox").add({
        user_id: doc.id,
        announcement_id: null,
        title: "Urgent: Premium Expires Within 24 Hours",
        body: "Renew via WhatsApp (0774337016) to keep Quantum Scanner & Safe A+ alerts active.",
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: "",
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });
    } else if (expMs - now.getTime() <= sevenDaysMs && !u.reminder_7d_sent_at) {
      await doc.ref.update({ reminder_7d_sent_at: nowIso });
      await db.collection("inbox").add({
        user_id: doc.id,
        announcement_id: null,
        title: "Premium Expires in 7 Days",
        body: "Your BlazeX Premium access expires within 7 days. Renew early to avoid interruption.",
        image_url: "",
        button_label: "",
        button_url: "",
        app_download_url: "",
        is_read: false,
        read_at: null,
        created_at: nowIso,
      });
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
      await doc.ref.update({
        status: "active",
        published_at: nowIso,
        updated_at: nowIso,
      });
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
      await doc.ref.update({
        status: "published",
        published_at: nowIso,
        updated_at: nowIso,
      });
    }
  }

  // 4. Revert expired offers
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
});
