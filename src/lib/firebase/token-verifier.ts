import crypto from "node:crypto";

interface DecodedFirebaseToken {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
  aud: string;
  iss: string;
  exp: number;
  iat: number;
}

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null =
  null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && cachedCerts.expiresAt > Date.now()) {
    return cachedCerts.certs;
  }

  const res = await fetch(
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com",
    { cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error("Unable to fetch Google Firebase public certificates.");
  }

  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = { certs, expiresAt: Date.now() + maxAgeMs };
  return certs;
}

function base64UrlDecode(str: string): Buffer {
  const normalized = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  return Buffer.from(
    pad ? normalized + "=".repeat(4 - pad) : normalized,
    "base64"
  );
}

/**
 * Cryptographically verifies a Firebase Auth ID token against Google's official X.509 certs
 * without requiring a Service Account private key.
 */
export async function verifyFirebaseIdTokenPublic(
  idToken: string
): Promise<DecodedFirebaseToken> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("Missing FIREBASE_PROJECT_ID / NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  }

  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Invalid Firebase token format");

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(base64UrlDecode(headerB64).toString("utf8")) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString("utf8")) as {
    sub?: string;
    user_id?: string;
    email?: string;
    name?: string;
    picture?: string;
    aud?: string;
    iss?: string;
    exp?: number;
    iat?: number;
  };

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported token algorithm");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error("Firebase token expired");
  }
  if (payload.aud !== projectId) {
    throw new Error("Firebase token audience mismatch");
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Firebase token issuer mismatch");
  }

  const uid = payload.sub || payload.user_id;
  if (!uid) throw new Error("Firebase token missing subject UID");

  const certs = await getGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error("Matching Google public certificate not found");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const valid = verifier.verify(certPem, base64UrlDecode(sigB64));
  if (!valid) {
    throw new Error("Invalid Firebase token signature");
  }

  return {
    uid,
    email: (payload.email || "").toLowerCase(),
    name: payload.name,
    picture: payload.picture,
    aud: payload.aud,
    iss: payload.iss,
    exp: payload.exp,
    iat: payload.iat || nowSec,
  };
}

/**
 * Helper to decode Firestore REST document fields into plain JS values.
 */
export function fromFirestoreValue(val: Record<string, unknown>): unknown {
  if ("stringValue" in val) return val.stringValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    const arr = (val.arrayValue as { values?: Array<Record<string, unknown>> })?.values || [];
    return arr.map(fromFirestoreValue);
  }
  if ("mapValue" in val) {
    const fields =
      (val.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

export function toFirestoreFields(
  obj: Record<string, unknown>
): Record<string, Record<string, unknown>> {
  const fields: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) {
      fields[k] = { nullValue: null };
    } else if (typeof v === "string") {
      fields[k] = { stringValue: v };
    } else if (typeof v === "boolean") {
      fields[k] = { booleanValue: v };
    } else if (typeof v === "number") {
      fields[k] = Number.isInteger(v)
        ? { integerValue: String(v) }
        : { doubleValue: v };
    } else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map((item) => toFirestoreFields({ v: item }).v),
        },
      };
    } else if (typeof v === "object") {
      fields[k] = {
        mapValue: { fields: toFirestoreFields(v as Record<string, unknown>) },
      };
    }
  }
  return fields;
}

export async function firestoreRestGetDoc(
  collection: string,
  docId: string,
  idToken: string
): Promise<Record<string, unknown> | null> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${docId}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const json = (await res.json()) as {
    fields?: Record<string, Record<string, unknown>>;
  };
  if (!json.fields) return null;
  const out: Record<string, unknown> = { id: docId };
  for (const [k, v] of Object.entries(json.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  return out;
}

export async function firestoreRestCreateDoc(
  collection: string,
  docId: string,
  data: Record<string, unknown>,
  idToken: string
): Promise<boolean> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}?documentId=${encodeURIComponent(
    docId
  )}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields: toFirestoreFields(data) }),
  });
  return res.ok;
}

export async function firestoreRestListCollection(
  collection: string,
  idToken: string
): Promise<Array<Record<string, unknown>>> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}?pageSize=100`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
    cache: "no-store",
  });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    documents?: Array<{
      name: string;
      fields?: Record<string, Record<string, unknown>>;
    }>;
  };
  return (json.documents || []).map((doc) => {
    const id = doc.name.split("/").pop() || "";
    const out: Record<string, unknown> = { id };
    for (const [k, v] of Object.entries(doc.fields || {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  });
}
