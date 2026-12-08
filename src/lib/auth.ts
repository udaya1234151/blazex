import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getAdminAuth,
  getAdminDb,
  isFirebaseAdminConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/firebase/admin";
import {
  firestoreRestGetDoc,
  verifyFirebaseIdTokenPublic,
} from "@/lib/firebase/token-verifier";
import type {
  StaffMember,
  StaffPermissions,
  UserProfile,
} from "@/types/database";

const FULL_PERMISSIONS: StaffPermissions = {
  dashboard: true,
  users: true,
  signals: true,
  announcements: true,
  releases: true,
  packages: true,
  payments: true,
  content: true,
  support: true,
  team: true,
  security: true,
  settings: true,
};

const EMPTY_PERMISSIONS: StaffPermissions = {
  dashboard: false,
  users: false,
  signals: false,
  announcements: false,
  releases: false,
  packages: false,
  payments: false,
  content: false,
  support: false,
  team: false,
  security: false,
  settings: false,
};

export interface AuthContext {
  userId: string;
  email: string;
  profile: UserProfile;
  staff: StaffMember | null;
  permissions: StaffPermissions;
  isAdmin: boolean;
  isPremiumActive: boolean;
}

export async function getServerAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  try {
    if (isFirebaseAdminConfigured()) {
      const decoded = await getAdminAuth().verifySessionCookie(
        sessionCookie,
        true
      );
      const db = getAdminDb();
      const userSnap = await db.collection("users").doc(decoded.uid).get();
      if (!userSnap.exists) return null;

      const profile = { id: userSnap.id, ...userSnap.data() } as UserProfile;
      if (profile.status !== "active") return null;

      const isAdmin = profile.role === "admin";
      const notExpired =
        profile.is_lifetime ||
        !profile.expiry_date ||
        new Date(profile.expiry_date).getTime() > Date.now();

      const isPremiumActive =
        isAdmin || (profile.role === "premium" && notExpired);

      let staff: StaffMember | null = null;
      let permissions: StaffPermissions = EMPTY_PERMISSIONS;

      if (isAdmin) {
        const staffSnap = await db.collection("staff").doc(decoded.uid).get();
        if (staffSnap.exists && staffSnap.data()?.active) {
          const sData = { id: staffSnap.id, ...staffSnap.data() } as StaffMember;
          staff = sData;
          permissions =
            sData.staff_role === "super_admin"
              ? FULL_PERMISSIONS
              : sData.permissions;
        } else {
          permissions = FULL_PERMISSIONS;
        }
      }

      return {
        userId: decoded.uid,
        email: decoded.email || profile.email,
        profile,
        staff,
        permissions,
        isAdmin,
        isPremiumActive,
      };
    }

    // Fallback when Admin Service Account key isn't added yet:
    // Verify Firebase ID token cryptographically via Google's public X.509 certs
    const decoded = await verifyFirebaseIdTokenPublic(sessionCookie);
    const doc = await firestoreRestGetDoc("users", decoded.uid, sessionCookie);

    const nowIso = new Date().toISOString();
    const profile: UserProfile = doc
      ? (doc as unknown as UserProfile)
      : {
          id: decoded.uid,
          email: decoded.email,
          full_name: decoded.name || "",
          phone: "",
          avatar_url: decoded.picture || "",
          role: "free",
          plan: "free",
          status: "active",
          expiry_date: null,
          is_lifetime: false,
          internal_notes: "",
          preferred_language: "en",
          last_login_at: nowIso,
          last_ip: "",
          last_device: "",
          reminder_7d_sent_at: null,
          reminder_1d_sent_at: null,
          deleted_at: null,
          created_at: nowIso,
          updated_at: nowIso,
        };

    if (profile.status !== "active") return null;

    const isAdmin = profile.role === "admin";
    const notExpired =
      profile.is_lifetime ||
      !profile.expiry_date ||
      new Date(profile.expiry_date).getTime() > Date.now();
    const isPremiumActive =
      isAdmin || (profile.role === "premium" && notExpired);

    return {
      userId: decoded.uid,
      email: decoded.email || profile.email,
      profile,
      staff: null,
      permissions: isAdmin ? FULL_PERMISSIONS : EMPTY_PERMISSIONS,
      isAdmin,
      isPremiumActive,
    };
  } catch {
    return null;
  }
}

export async function requireMember(): Promise<AuthContext> {
  const ctx = await getServerAuthContext();
  if (!ctx) redirect("/login");
  return ctx;
}

export async function requireAdmin(
  moduleKey?: keyof StaffPermissions
): Promise<AuthContext> {
  const ctx = await getServerAuthContext();
  if (!ctx) redirect("/login");
  if (!ctx.isAdmin) redirect("/dashboard");
  if (moduleKey && !ctx.permissions[moduleKey]) {
    redirect("/admin?denied=" + moduleKey);
  }
  return ctx;
}
