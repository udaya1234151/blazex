/**
 * BlazeX Signals - Firebase Firestore Seed Script
 * Run with: npm run seed
 * Requires FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in .env.local
 */
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  DEFAULT_LANDING_CONTENT,
  DEFAULT_PACKAGES,
  DEFAULT_SITE_SETTINGS,
} from "../src/lib/defaults";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  console.error(
    "Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY in environment."
  );
  process.exit(1);
}

if (getApps().length === 0) {
  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

const db = getFirestore();

async function seed() {
  console.log("Seeding BlazeX Signals Firestore database...");
  const nowIso = new Date().toISOString();

  // 1. Site settings
  await db
    .collection("siteSettings")
    .doc("default")
    .set({ ...DEFAULT_SITE_SETTINGS, updated_at: nowIso }, { merge: true });
  console.log("✓ siteSettings seeded");

  // 2. Content blocks (CMS)
  for (const [key, data] of Object.entries(DEFAULT_LANDING_CONTENT)) {
    await db
      .collection("contentBlocks")
      .doc(key)
      .set(
        {
          key,
          draft_data: data,
          published_data: data,
          updated_at: nowIso,
        },
        { merge: true }
      );
  }
  console.log("✓ contentBlocks seeded");

  // 3. Default Packages (LKR 4,900 / 10,000 / 25,000)
  for (const pkg of DEFAULT_PACKAGES) {
    await db
      .collection("packages")
      .doc(pkg.slug)
      .set(
        {
          id: pkg.slug,
          slug: pkg.slug,
          name: pkg.name,
          price_lkr: pkg.price_lkr,
          duration_days: pkg.duration_days,
          is_lifetime: pkg.is_lifetime,
          badge: pkg.badge,
          description: pkg.description,
          features: pkg.features,
          active: pkg.active,
          is_highlighted: pkg.is_highlighted,
          sort_order: pkg.sort_order,
          discount_price_lkr: null,
          offer_label: "",
          offer_ends_at: null,
          created_at: nowIso,
          updated_at: nowIso,
        },
        { merge: true }
      );
  }
  console.log("✓ Default packages (4,900 / 10,000 / 25,000 LKR) seeded");

  // 4. Demo Coupons
  await db.collection("coupons").doc("BLAZE10").set(
    {
      id: "BLAZE10",
      code: "BLAZE10",
      discount_type: "percent",
      discount_value: 10,
      max_uses: 100,
      current_uses: 0,
      expires_at: null,
      applicable_package_ids: null,
      active: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    { merge: true }
  );
  await db.collection("coupons").doc("VIP2000").set(
    {
      id: "VIP2000",
      code: "VIP2000",
      discount_type: "fixed",
      discount_value: 2000,
      max_uses: 50,
      current_uses: 0,
      expires_at: null,
      applicable_package_ids: null,
      active: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    { merge: true }
  );
  console.log("✓ Demo coupons seeded");

  // Note: Signals are published live by Admin only (no fake demo signals seeded).

  // 5. Default Android Release
  const existingReleases = await db.collection("appReleases").limit(1).get();
  if (existingReleases.empty) {
    await db.collection("appReleases").add({
      version: "v2.4.0",
      platform: "Android APK",
      download_url: "https://blazexsoftware.com/downloads/blazex-signals-v2.4.0.apk",
      changelog:
        "• Upgraded Quantum Scanner to 14 confluence modules\n• Added 1-Hour background scan worker\n• New Order Book & Trader Sentiment heatmap\n• Safe A+ priority notification channel",
      release_date: nowIso,
      is_mandatory: false,
      visibility: "premium_only",
      auto_send_on_upgrade: true,
      is_active: true,
      download_count: 184,
      created_by: null,
      created_at: nowIso,
      updated_at: nowIso,
    });
    console.log("✓ Default Android release seeded");
  }

  // 7. Initial Announcement
  const existingAnns = await db.collection("announcements").limit(1).get();
  if (existingAnns.empty) {
    await db.collection("announcements").add({
      title: "BlazeX Quantum Engine v2.4 Live",
      body: "All 14 confluence modules and the 1-hour autonomous background scan worker are live on Android v2.4.0.",
      image_url: "",
      button_label: "",
      button_url: "",
      include_app_link: false,
      audience_type: "all_premium",
      audience_filter: {},
      delivery_in_app: true,
      delivery_email: false,
      pinned_banner: true,
      status: "published",
      scheduled_for: null,
      published_at: nowIso,
      created_by: null,
      created_at: nowIso,
      updated_at: nowIso,
    });
    console.log("✓ Initial announcement seeded");
  }

  console.log("BlazeX Signals Firestore seed completed.");
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
