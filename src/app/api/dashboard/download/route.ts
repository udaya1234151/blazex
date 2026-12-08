import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

const Schema = z.object({
  releaseId: z.string().min(1),
});

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isPremiumActive) {
    return NextResponse.json(
      { error: "Premium membership required to download Android APK." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid release ID" }, { status: 400 });
    }

    const db = getAdminDb();
    const relRef = db.collection("appReleases").doc(parsed.data.releaseId);
    const relSnap = await relRef.get();

    if (!relSnap.exists || !relSnap.data()?.is_active) {
      return NextResponse.json({ error: "Release not found" }, { status: 404 });
    }

    const release = relSnap.data()!;
    if (release.visibility === "admin_only" && !auth.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await db.collection("appDownloads").add({
      release_id: relSnap.id,
      user_id: auth.userId,
      downloaded_at: new Date().toISOString(),
    });

    await relRef.update({
      download_count: FieldValue.increment(1),
    });

    return NextResponse.json({ downloadUrl: release.download_url });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
