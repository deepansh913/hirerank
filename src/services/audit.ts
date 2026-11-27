import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

/** Best-effort audit logging for sensitive HR actions. Never throws. */
export async function audit(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action.slice(0, 100),
        entityType: params.entityType.slice(0, 60),
        entityId: params.entityId ?? null,
        metadata: params.metadata
          ? (params.metadata as unknown as Prisma.InputJsonValue)
          : undefined,
      },
    });
  } catch (err) {
    console.error("[audit] Failed to write audit log:", err);
  }
}
