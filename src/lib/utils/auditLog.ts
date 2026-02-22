import { db } from "@/db";
import { auditLogs } from "@/db/schema/auditLogs";

interface AuditEvent {
  userId?: string | null;
  action: "CREATE" | "UPDATE" | "DELETE";
  entity: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}

export async function auditLog(event: AuditEvent): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      userId: event.userId,
      action: event.action,
      entity: event.entity,
      entityId: event.entityId,
      before: event.before ?? null,
      after: event.after ?? null,
      ip: event.ip,
      userAgent: event.userAgent,
    });
  } catch (err) {
    console.error("[auditLog] Failed to write audit log:", err);
  }
}
