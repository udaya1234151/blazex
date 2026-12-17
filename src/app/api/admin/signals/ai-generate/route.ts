import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { logAuditEvent } from "@/lib/audit";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  analyzePairWithAiConfluence,
  fetchAllBinanceFuturesPairs,
  scanAllBinancePairsWithAi,
  type GeneratedAiSignal,
} from "@/lib/ai-signal-engine";

const Schema = z.object({
  pair: z.string().max(24).optional(),
  autoScan: z.boolean().optional().default(true),
  autoPublishType: z.enum(["none", "free", "premium"]).optional().default("none"),
  publishCount: z.number().int().min(1).max(2).optional().default(1),
  notifyPremium: z.boolean().optional().default(false),
});

export async function GET() {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.signals) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const pairs = await fetchAllBinanceFuturesPairs();
    return NextResponse.json({ ok: true, total: pairs.length, pairs });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to fetch Binance Futures pairs.",
      },
      { status: 500 }
    );
  }
}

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

    const { pair, autoScan, autoPublishType, publishCount, notifyPremium } =
      parsed.data;

    let generated: GeneratedAiSignal;
    let toPublishList: GeneratedAiSignal[] = [];
    let totalUniverse = 1;
    let scannedSummary: Array<{
      pair: string;
      direction: string;
      confirmations_passed: number;
      confirmations_total: number;
      win_rate: number;
    }> = [];

    if (!autoScan && pair && pair.trim().length >= 5) {
      generated = await analyzePairWithAiConfluence(pair.trim());
      toPublishList = [generated];
    } else {
      const result = await scanAllBinancePairsWithAi(28);
      generated = result.best;
      totalUniverse = result.totalUniverse;
      toPublishList = result.topTwo.slice(0, publishCount);
      scannedSummary = result.scanned.slice(0, 12).map((s) => ({
        pair: s.pair,
        direction: s.direction,
        confirmations_passed: s.confirmations_passed,
        confirmations_total: s.confirmations_total,
        win_rate: s.win_rate,
      }));
    }

    const publishedSignals: Array<Record<string, unknown>> = [];

    if (autoPublishType !== "none") {
      const db = getAdminDb();
      const nowIso = new Date().toISOString();

      for (const sig of toPublishList) {
        const docPayload = {
          type: autoPublishType,
          pair: sig.pair,
          direction: sig.direction,
          entry_price: sig.entry_price,
          tp1: sig.tp1,
          tp2: sig.tp2,
          tp3: sig.tp3,
          sl: sig.sl,
          leverage: sig.leverage,
          conviction_score: sig.conviction_score,
          win_rate: sig.win_rate,
          ai_generated: true,
          confirmations: sig.confirmations,
          grade: sig.grade,
          safe_a_plus: sig.safe_a_plus,
          risk_level: sig.risk_level,
          status: "active",
          pnl_percent: 0,
          chart_image_url: "",
          notes: sig.notes,
          pinned: autoPublishType === "free",
          archived: false,
          scheduled_for: null,
          published_at: nowIso,
          created_by: auth.userId,
          created_at: nowIso,
          updated_at: nowIso,
        };

        const ref = await db.collection("signals").add(docPayload);
        publishedSignals.push({ id: ref.id, ...docPayload });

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
                title: `🤖 AI ${sig.pair} ${sig.direction} (${sig.confirmations_passed}/${sig.confirmations_total} Confirmations)`,
                body: `Entry: $${sig.entry_price} | TP1: $${sig.tp1} | SL: $${sig.sl} | Est. Winrate: ${sig.win_rate}%`,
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
            pair: sig.pair,
            direction: sig.direction,
            confirmations: `${sig.confirmations_passed}/${sig.confirmations_total}`,
            win_rate: sig.win_rate,
          },
          ipAddress: ip,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      generated,
      totalUniverse,
      scannedSummary,
      publishedSignal: publishedSignals[0] ?? null,
      publishedSignals,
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
