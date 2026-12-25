import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { requireEnv } from "@/lib/env";

// One client for the whole server. The build holds two copies of this file, one
// for pages and one for route handlers (/api/health, /api/availability), each
// with its own PrismaClient class. So "is it my PrismaClient?" can't be asked in
// production: each copy threw out the other's client and closed its connections
// while a page was still using them ("Cannot use a pool after calling end on
// the pool", 25 Dec 2026).
//
// In development the client is also kept across hot reloads. After a schema
// change (`prisma migrate dev` regenerates the client), the kept client still
// knows only the old columns ("Unknown argument …" on save, 18 Nov 2026), so
// one made from another generated client is replaced. The old one is never
// closed here, because a request may still be using it: its idle connections
// close by themselves after 10 seconds.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client(): PrismaClient {
  const kept = globalForPrisma.prisma;
  if (kept && (process.env.NODE_ENV === "production" || kept instanceof PrismaClient)) return kept;
  const adapter = new PrismaPg({ connectionString: requireEnv("DATABASE_URL") });
  const fresh = new PrismaClient({ adapter });
  globalForPrisma.prisma = fresh;
  return fresh;
}

/**
 * The app's database client. It connects on first use rather than on import,
 * so building the site (which imports every route) needs no database.
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const real = client();
    const value = Reflect.get(real, property, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
