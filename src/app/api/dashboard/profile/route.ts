import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const db = getAdminDb();
    await db
      .collection("users")
      .doc(auth.userId)
      .update({
        full_name: String(body.full_name || "").slice(0, 120),
        phone: String(body.phone || "").slice(0, 40),
        preferred_language: body.preferred_language === "si" ? "si" : "en",
        updated_at: new Date().toISOString(),
      });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
