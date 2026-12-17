import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  analyzePairWithAiConfluence,
  DEFAULT_SCAN_PAIRS,
  scanTopPairsWithAi,
} from "@/lib/ai-signal-engine";

const Schema = z.object({
  pair: z.string().max(24).optional(),
  autoScan: z.boolean().optional().default(true),
  autoPublishType: z.enum(["none", "free", "premium"]).optional().default("none"),
  notifyPremium: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.signals) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`ai-gen:${auth.userId}:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a minute before scanning again." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid AI generator parameters." },
        { status: 400 }
      );
    }

    const { pair, autoScan, autoPublishType, notifyPremium } = parsed.data;

    let generated;
    let scannedSummary: Array<{
      pair: string;
      direction: string;
      confirmations_passed: number;
      confirmations_total: number;
      win_rate: number;
    }> = [];

    if (!autoScan && pair && pair.trim().length >= 5) {
      generated = await analyzePairWithAiConfluence(pair.trim());
    } else {
      const result = await scanTopPairsWithAi(DEFAULT_SCAN_PAIRS);
      generated = result.best;
      scannedSummary = result.scanned.map((s) => ({
        pair: s.pair,
        direction: s.direction,
        confirmations_passed: s.confirmations_passed,
        confirmations_total: s.confirmations_total,
        win_rate: s.win_rate,
      }));
    }

    let publishedSignal = null;
    if (autoPublishType !== "none") {
      const db = getAdminDb();
      const nowIso = new Date().toISOString();
      const docPayload = {
        type: autoPublishType,
        pair: generated.pair,
        direction: generated.direction,
        entry_price: generated.entry_price,
        tp1: generated.tp1,
        tp2: generated.tp2,
        tp3: generated.tp3,
        sl: generated.sl,
        leverage: generated.leverage,
        conviction_score: generated.conviction_score,
        win_rate: generated.win_rate,
        ai_generated: true,
        confirmations: generated.confirmations,
        grade: generated.grade,
        safe_a_plus: generated.safe_a_plus,
        risk_level: generated.risk_level,
        status: "active",
        pnl_percent: 0,
        chart_image_url: "",
        notes: generated.notes,
        pinned: autoPublishType === "free",
        archived: false,
        scheduled_for: null,
        published_at: nowIso,
        created_by: auth.userId,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const ref = await db.collection("signals").add(docPayload);
      publishedSignal = { id: ref.id, ...docPayload };

      if (autoPublishType === "premium" && notifyPremium) {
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
              title: `🤖 AI ${generated.pair} ${generated.direction} (${generated.confirmations_passed}/${generated.confirmations_total} Confirmations)`,
              body: `Entry: $${generated.entry_price} | TP1: $${generated.tp1} | SL: $${generated.sl} | Est. Winrate: ${generated.win_rate}%`,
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
        action: `signal.ai_publish_${autoPublishType}`,
        entityType: "signals",
        entityId: ref.id,
        afterData: {
          pair: generated.pair,
          direction: generated.direction,
          confirmations: `${generated.confirmations_passed}/${generated.confirmations_total}`,
          win_rate: generated.win_rate,
        },
        ipAddress: ip,
      });
    }

    return NextResponse.json({
      ok: true,
      generated,
      scannedSummary,
      publishedSignal,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to run AI market confluence scan.",
      },
      { status: 500 }
    );
  }
}
