import { NextResponse } from "next/server";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { sendTransactionalEmail } from "@/lib/email";
import { scanAllBinancePairsWithAi } from "@/lib/ai-signal-engine";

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

  // 5. Optional: Auto-generate up to 2 daily AI free signals if AI_AUTO_FREE_SIGNAL=true
  const aiFreeGeneratedPairs: string[] = [];
  if (process.env.AI_AUTO_FREE_SIGNAL === "true") {
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const freeSnap = await db
      .collection("signals")
      .where("type", "==", "free")
      .get();
    const todayFreeDocs = freeSnap.docs.filter((d) => {
      const pub = d.data().published_at;
      return pub && pub >= todayStart.toISOString();
    });
    const needed = Math.max(0, 2 - todayFreeDocs.length);

    if (needed > 0) {
      try {
        const existingPairs = new Set(
          todayFreeDocs.map((d) => String(d.data().pair || ""))
        );
        const { scanned } = await scanAllBinancePairsWithAi(28);
        const picks = scanned
          .filter((s) => !existingPairs.has(s.pair))
          .slice(0, needed);

        for (const pick of picks) {
          await db.collection("signals").add({
            type: "free",
            pair: pick.pair,
            direction: pick.direction,
            entry_price: pick.entry_price,
            tp1: pick.tp1,
            tp2: pick.tp2,
            tp3: pick.tp3,
            sl: pick.sl,
            leverage: pick.leverage,
            conviction_score: pick.conviction_score,
            win_rate: pick.win_rate,
            ai_generated: true,
            confirmations: pick.confirmations,
            grade: pick.grade,
            safe_a_plus: pick.safe_a_plus,
            risk_level: pick.risk_level,
            status: "active",
            pnl_percent: 0,
            chart_image_url: "",
            notes: pick.notes,
            pinned: true,
            archived: false,
            scheduled_for: null,
            published_at: nowIso,
            created_by: "ai-cron",
            created_at: nowIso,
            updated_at: nowIso,
          });
          aiFreeGeneratedPairs.push(pick.pair);
        }
      } catch (err) {
        console.error("AI auto free signal cron failed:", err);
      }
    }
  }

  return NextResponse.json({
    ok: true,
    downgradedCount,
    reminded7d,
    reminded1d,
    aiFreeGeneratedPairs,
    ranAt: nowIso,
  });
}
