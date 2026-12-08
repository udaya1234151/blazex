import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getServerAuthContext } from "@/lib/auth";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import { firestoreRestListCollection } from "@/lib/firebase/token-verifier";

export async function GET() {
  const auth = await getServerAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let rawMessages: Array<Record<string, unknown>> = [];
  if (isFirebaseAdminConfigured()) {
    const db = getAdminDb();
    const snap = await db
      .collection("inbox")
      .where("user_id", "==", auth.userId)
      .get();
    rawMessages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value || "";
    if (token) {
      const docs = await firestoreRestListCollection("inbox", token);
      rawMessages = docs.filter((m) => m.user_id === auth.userId);
    }
  }

  const messages = rawMessages.sort((a, b) =>
    String(b.created_at || "").localeCompare(String(a.created_at || ""))
  );

  return NextResponse.json({ messages });
}

export async function PATCH(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ ok: true });
  }

  const body = await request.json();
  const db = getAdminDb();
  const nowIso = new Date().toISOString();

  if (body.markAll) {
    const snap = await db
      .collection("inbox")
      .where("user_id", "==", auth.userId)
      .where("is_read", "==", false)
      .get();
    const batch = db.batch();
    snap.docs.forEach((doc) => {
      batch.update(doc.ref, { is_read: true, read_at: nowIso });
    });
    await batch.commit();
    return NextResponse.json({ ok: true });
  }

  if (body.id) {
    const ref = db.collection("inbox").doc(String(body.id));
    const doc = await ref.get();
    if (doc.exists && doc.data()?.user_id === auth.userId) {
      await ref.update({ is_read: true, read_at: nowIso });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
