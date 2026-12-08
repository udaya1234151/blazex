import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthContext } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const Schema = z.object({
  packageId: z.string().optional().default(""),
  packageName: z.string().min(1).max(120),
  amountLkr: z.number().int().min(0).max(5_000_000),
  email: z.string().email(),
  name: z.string().max(120).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  couponCode: z.string().max(40).optional().default(""),
  quotationRef: z.string().max(60).optional().default(""),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`pay-req:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment request details." },
        { status: 400 }
      );
    }

    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json({ ok: true, mode: "preview" });
    }

    const auth = await getServerAuthContext();
    const db = getAdminDb();

    let matchedUserId = auth?.userId ?? null;
    if (!matchedUserId) {
      const userSnap = await db
        .collection("users")
        .where("email", "==", parsed.data.email.toLowerCase())
        .limit(1)
        .get();
      matchedUserId = userSnap.empty ? null : userSnap.docs[0].id;
    }

    const docRef = await db.collection("paymentRequests").add({
      user_id: matchedUserId,
      user_email: parsed.data.email.toLowerCase(),
      user_name: parsed.data.name,
      user_phone: parsed.data.phone,
      package_id: parsed.data.packageId || null,
      package_name: parsed.data.packageName,
      amount_lkr: parsed.data.amountLkr,
      coupon_code: parsed.data.couponCode.toUpperCase(),
      status: "pending",
      notes: parsed.data.quotationRef
        ? `WhatsApp Quotation Ref: ${parsed.data.quotationRef}`
        : "",
      resolved_by: null,
      resolved_at: null,
      created_at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, id: docRef.id });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
