import "server-only";
import { prisma } from "./db";

export async function log(actorId: string, action: string, detail: string) {
  try { await prisma.auditLog.create({ data: { actorId, action, detail } }); } catch {}
}
