import {
  getAdminDb,
  isFirebaseAdminConfigured,
} from "@/lib/firebase/admin";

export interface AuditInput {
  actorId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  ipAddress?: string;
}

export async function logAuditEvent(input: AuditInput) {
  if (!isFirebaseAdminConfigured()) return;
  try {
    const db = getAdminDb();
    await db.collection("auditLogs").add({
      actor_id: input.actorId,
      actor_email: input.actorEmail,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId ?? "",
      before_data: input.beforeData ?? null,
      after_data: input.afterData ?? null,
      ip_address: input.ipAddress ?? "",
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
