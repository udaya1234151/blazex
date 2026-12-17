import {
  DEFAULT_LANDING_CONTENT,
  DEFAULT_PACKAGES,
  DEFAULT_SITE_SETTINGS,
} from "@/lib/defaults";
import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";
import type {
  LandingContent,
  PackagePlan,
  Signal,
  SiteSettings,
} from "@/types/database";

export interface PublicTickerItem {
  pair: string;
  direction: "LONG" | "SHORT";
  status: string;
  winRate?: number;
  pnlPercent: number;
  safeAPlus: boolean;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isFirebaseAdminConfigured()) return DEFAULT_SITE_SETTINGS;
  try {
    const snap = await getAdminDb()
      .collection("siteSettings")
      .doc("default")
      .get();
    if (!snap.exists) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...snap.data() } as SiteSettings;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getLandingContent(
  useDraft = false
): Promise<LandingContent> {
  if (!isFirebaseAdminConfigured()) return DEFAULT_LANDING_CONTENT;
  try {
    const snap = await getAdminDb().collection("contentBlocks").get();
    if (snap.empty) return DEFAULT_LANDING_CONTENT;

    const merged: Record<string, unknown> = { ...DEFAULT_LANDING_CONTENT };
    for (const doc of snap.docs) {
      const row = doc.data();
      const payload = useDraft ? row.draft_data : row.published_data;
      if (payload && Object.keys(payload).length > 0) {
        merged[doc.id] = payload;
      }
    }
    return merged as unknown as LandingContent;
  } catch {
    return DEFAULT_LANDING_CONTENT;
  }
}

export async function getActivePackages(): Promise<PackagePlan[]> {
  if (!isFirebaseAdminConfigured()) return DEFAULT_PACKAGES;
  try {
    const snap = await getAdminDb()
      .collection("packages")
      .where("active", "==", true)
      .get();
    if (snap.empty) return DEFAULT_PACKAGES;

    const list = snap.docs.map((doc) => {
      const p = { id: doc.id, ...doc.data() } as PackagePlan;
      const offerExpired =
        p.offer_ends_at && new Date(p.offer_ends_at).getTime() <= Date.now();
      return {
        ...p,
        features: Array.isArray(p.features) ? p.features : [],
        discount_price_lkr: offerExpired ? null : p.discount_price_lkr ?? null,
        offer_label: offerExpired ? "" : p.offer_label || "",
        offer_ends_at: offerExpired ? null : p.offer_ends_at ?? null,
      };
    });

    return list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  } catch {
    return DEFAULT_PACKAGES;
  }
}

export async function getTodayFreeSignalsForUser(limit = 2): Promise<Signal[]> {
  if (!isFirebaseAdminConfigured()) return [];
  try {
    const nowIso = new Date().toISOString();
    const snap = await getAdminDb()
      .collection("signals")
      .where("type", "==", "free")
      .where("archived", "==", false)
      .get();

    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Signal))
      .filter(
        (s) =>
          s.status !== "scheduled" &&
          (!s.published_at || s.published_at <= nowIso)
      )
      .sort((a, b) =>
        (b.published_at || b.created_at).localeCompare(
          a.published_at || a.created_at
        )
      )
      .slice(0, limit);
  } catch {
    return [];
  }
}

export async function getTodayFreeSignalForUser(): Promise<Signal | null> {
  const list = await getTodayFreeSignalsForUser(1);
  return list[0] ?? null;
}

/**
 * Returns non-sensitive summary metadata of admin-published signals for the public ticker
 * (never exposes active premium entry/TP/SL prices to guests).
 */
export async function getPublicSignalTicker(): Promise<PublicTickerItem[]> {
  if (!isFirebaseAdminConfigured()) return [];
  try {
    const nowIso = new Date().toISOString();
    const snap = await getAdminDb()
      .collection("signals")
      .where("archived", "==", false)
      .get();

    return snap.docs
      .map((d) => d.data() as Signal)
      .filter(
        (s) =>
          s.status !== "scheduled" &&
          (!s.published_at || s.published_at <= nowIso)
      )
      .sort((a, b) =>
        (b.published_at || b.created_at).localeCompare(
          a.published_at || a.created_at
        )
      )
      .slice(0, 10)
      .map((s) => ({
        pair: s.pair,
        direction: s.direction,
        status: s.status.replace("_", " ").toUpperCase(),
        winRate: s.win_rate,
        pnlPercent: Number(s.pnl_percent || 0),
        safeAPlus: Boolean(s.safe_a_plus),
      }));
  } catch {
    return [];
  }
}
