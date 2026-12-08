import { NextResponse } from "next/server";
import { getServerAuthContext } from "@/lib/auth";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";

export async function GET() {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.security) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getAdminDb();
  const [
    users,
    signals,
    packages,
    payments,
    paymentRequests,
    announcements,
    appReleases,
    supportTickets,
    auditLogs,
  ] = await Promise.all([
    db.collection("users").get(),
    db.collection("signals").get(),
    db.collection("packages").get(),
    db.collection("payments").get(),
    db.collection("paymentRequests").get(),
    db.collection("announcements").get(),
    db.collection("appReleases").get(),
    db.collection("supportTickets").get(),
    db.collection("auditLogs").limit(500).get(),
  ]);

  const mapDocs = (snap: FirebaseFirestore.QuerySnapshot) =>
    snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const backup = {
    exportedAt: new Date().toISOString(),
    exportedBy: auth.email,
    collections: {
      users: mapDocs(users),
      signals: mapDocs(signals),
      packages: mapDocs(packages),
      payments: mapDocs(payments),
      paymentRequests: mapDocs(paymentRequests),
      announcements: mapDocs(announcements),
      appReleases: mapDocs(appReleases),
      supportTickets: mapDocs(supportTickets),
      auditLogs: mapDocs(auditLogs),
    },
  };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="blazex-firebase-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}

export async function POST(request: Request) {
  const auth = await getServerAuthContext();
  if (!auth || !auth.isAdmin || !auth.permissions.security) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const db = getAdminDb();

  if (body.action === "revoke_session") {
    await db
      .collection("sessions")
      .doc(String(body.sessionId))
      .update({ revoked: true });
    if (body.userId) {
      await getAdminAuth().revokeRefreshTokens(String(body.userId)).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
