import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
  SESSION_EXPIRES_MS,
} from "@/lib/firebase/admin";
import {
  firestoreRestCreateDoc,
  firestoreRestGetDoc,
  verifyFirebaseIdTokenPublic,
} from "@/lib/firebase/token-verifier";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent") || "Web Terminal";

  const rl = checkRateLimit(`session:${ip}`, 20, 300_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const { idToken, fullName, phone } = body as {
      idToken?: string;
      fullName?: string;
      phone?: string;
    };

    if (!idToken) {
      return NextResponse.json({ error: "Missing ID token" }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const deviceSummary = ua.includes("Android")
      ? "Android Mobile"
      : ua.includes("iPhone")
      ? "iOS Mobile"
      : ua.includes("Windows")
      ? "Windows Desktop"
      : ua.includes("Mac")
      ? "macOS Desktop"
      : "Web Terminal";

    // Path A: Full Firebase Admin SDK configured (recommended for production)
    if (isFirebaseAdminConfigured()) {
      const adminAuth = getAdminAuth();
      const adminDb = getAdminDb();
      const decoded = await adminAuth.verifyIdToken(idToken, true);

      const userRef = adminDb.collection("users").doc(decoded.uid);
      const userSnap = await userRef.get();

      let role = "free";
      let status = "active";

      if (!userSnap.exists) {
        await userRef.set({
          id: decoded.uid,
          email: (decoded.email || "").toLowerCase(),
          full_name: fullName || decoded.name || "",
          phone: phone || "",
          avatar_url: decoded.picture || "",
          role: "free",
          plan: "free",
          status: "active",
          expiry_date: null,
          is_lifetime: false,
          internal_notes: "",
          preferred_language: "en",
          last_login_at: nowIso,
          last_ip: ip,
          last_device: deviceSummary,
          reminder_7d_sent_at: null,
          reminder_1d_sent_at: null,
          deleted_at: null,
          created_at: nowIso,
          updated_at: nowIso,
        });
      } else {
        const existing = userSnap.data()!;
        role = existing.role || "free";
        status = existing.status || "active";

        if (status !== "active") {
          return NextResponse.json(
            { error: `Account is currently ${status}. Contact support.` },
            { status: 403 }
          );
        }

        await userRef.update({
          last_login_at: nowIso,
          last_ip: ip,
          last_device: deviceSummary,
          updated_at: nowIso,
        });
      }

      await adminDb.collection("sessions").add({
        user_id: decoded.uid,
        device_info: deviceSummary,
        ip_address: ip,
        user_agent: ua.slice(0, 300),
        is_failed_attempt: false,
        revoked: false,
        last_active_at: nowIso,
        created_at: nowIso,
      });

      const sessionCookie = await adminAuth.createSessionCookie(idToken, {
        expiresIn: SESSION_EXPIRES_MS,
      });

      const cookieStore = await cookies();
      cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
        maxAge: Math.floor(SESSION_EXPIRES_MS / 1000),
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });

      return NextResponse.json({ ok: true, role });
    }

    // Path B: Public X.509 Certificate ID Token Verification + Firestore REST
    // Allows auth to work immediately using projectId before Service Account key is added
    const decoded = await verifyFirebaseIdTokenPublic(idToken);
    let profile = await firestoreRestGetDoc("users", decoded.uid, idToken);

    if (!profile) {
      const newProfile = {
        id: decoded.uid,
        email: decoded.email,
        full_name: fullName || decoded.name || "",
        phone: phone || "",
        avatar_url: decoded.picture || "",
        role: "free",
        plan: "free",
        status: "active",
        expiry_date: null,
        is_lifetime: false,
        internal_notes: "",
        preferred_language: "en",
        last_login_at: nowIso,
        last_ip: ip,
        last_device: deviceSummary,
        reminder_7d_sent_at: null,
        reminder_1d_sent_at: null,
        deleted_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      await firestoreRestCreateDoc("users", decoded.uid, newProfile, idToken).catch(
        () => false
      );
      profile = newProfile;
    }

    const status = String(profile.status || "active");
    if (status !== "active") {
      return NextResponse.json(
        { error: `Account is currently ${status}. Contact support.` },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, idToken, {
      maxAge: 3600,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return NextResponse.json({
      ok: true,
      role: String(profile.role || "free"),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed" },
      { status: 401 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    maxAge: 0,
    httpOnly: true,
    path: "/",
  });
  return NextResponse.json({ ok: true });
}
