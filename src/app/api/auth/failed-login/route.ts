import { NextResponse } from "next/server";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent") || "Web Terminal";
  const rl = checkRateLimit(`failed-login:${ip}`, 15, 300_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  if (!isFirebaseAdminConfigured()) return NextResponse.json({ ok: true });

  try {
    const { email } = (await request.json()) as { email?: string };
    if (!email) return NextResponse.json({ ok: true });

    const db = getAdminDb();
    const snap = await db
      .collection("users")
      .where("email", "==", email.toLowerCase())
      .limit(1)
      .get();

    if (!snap.empty) {
      await db.collection("sessions").add({
        user_id: snap.docs[0].id,
        device_info: "Failed Sign-In",
        ip_address: ip,
        user_agent: ua.slice(0, 300),
        is_failed_attempt: true,
        revoked: false,
        last_active_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
