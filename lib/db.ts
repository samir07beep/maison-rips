import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function datasourceUrl() {
  // Runtime should use the provider's pooled URL. Keep DATABASE_URL as a
  // backwards-compatible fallback for local development and one-off CLI work.
  const url = process.env.DATABASE_POOL_URL ?? process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL ?? "";
  if (!url.startsWith("postgres")) return url || undefined;

  const u = new URL(url);
  // Keep each warm Vercel function to one DB connection. A pooler is still
  // required to multiplex connections across concurrent serverless instances.
  if (!u.searchParams.has("connection_limit")) u.searchParams.set("connection_limit", "1");
  if (!u.searchParams.has("pool_timeout")) u.searchParams.set("pool_timeout", "20");
  if (process.env.DATABASE_POOLER_PGBOUNCER === "true" && !u.searchParams.has("pgbouncer")) {
    u.searchParams.set("pgbouncer", "true");
  }
  return u.toString();
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: datasourceUrl(),
    log: process.env.NODE_ENV === "development" ? ["error"] : [],
  });

// Reuse one PrismaClient across route bundles and warm Vercel serverless invocations.
globalForPrisma.prisma = prisma;
