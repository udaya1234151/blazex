import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const Schema = z.object({
  code: z.string().min(2).max(40),
  packageId: z.string().optional().default(""),
  basePrice: z.number().nonnegative(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`coupon:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coupon input" }, { status: 400 });
    }

    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        { error: "Coupon validation requires Firebase Admin credentials." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const code = parsed.data.code.trim().toUpperCase();
    const snap = await db
      .collection("coupons")
      .where("code", "==", code)
      .where("active", "==", true)
      .limit(1)
      .get();

    if (snap.empty) {
      return NextResponse.json(
        { error: "Coupon not found or inactive." },
        { status: 404 }
      );
    }

    const coupon = snap.docs[0].data();

    if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: "This coupon has expired." }, { status: 400 });
    }

    if (coupon.max_uses !== null && (coupon.current_uses || 0) >= coupon.max_uses) {
      return NextResponse.json(
        { error: "Coupon usage limit reached." },
        { status: 400 }
      );
    }

    if (
      Array.isArray(coupon.applicable_package_ids) &&
      coupon.applicable_package_ids.length > 0 &&
      parsed.data.packageId &&
      !coupon.applicable_package_ids.includes(parsed.data.packageId)
    ) {
      return NextResponse.json(
        { error: "Coupon is not valid for the selected plan." },
        { status: 400 }
      );
    }

    const discount =
      coupon.discount_type === "percent"
        ? Math.round((parsed.data.basePrice * coupon.discount_value) / 100)
        : coupon.discount_value;

    const finalPrice = Math.max(0, parsed.data.basePrice - discount);

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountLkr: discount,
      finalPrice,
    });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
