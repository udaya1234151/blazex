/**
 * BlazeX Signals - Safe Admin Promotion CLI
 * Usage: npm run make-admin -- thinethsilent@gmail.com
 * Requires FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY in .env.local
 */
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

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

const targetEmail = (process.argv[2] || "").trim().toLowerCase();
if (!targetEmail || !targetEmail.includes("@")) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  console.error(
    "Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY in .env.local."
  );
  process.exit(1);
}

if (getApps().length === 0) {
  initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

async function run() {
  const auth = getAuth();
  const db = getFirestore();
  const userRecord = await auth.getUserByEmail(targetEmail);
  const nowIso = new Date().toISOString();

  await db
    .collection("users")
    .doc(userRecord.uid)
    .set(
      {
        id: userRecord.uid,
        email: targetEmail,
        full_name: userRecord.displayName || "BlazeX Admin",
        phone: userRecord.phoneNumber || "",
        avatar_url: userRecord.photoURL || "",
        role: "admin",
        plan: "Lifetime VIP",
        status: "active",
        expiry_date: null,
        is_lifetime: true,
        updated_at: nowIso,
      },
      { merge: true }
    );

  console.log(`✓ Promoted ${targetEmail} (UID: ${userRecord.uid}) to role=admin.`);
}

run().catch((err) => {
  console.error("Failed to promote admin:", err.message || err);
  process.exit(1);
});
