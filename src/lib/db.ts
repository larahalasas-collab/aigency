/**
 * Prisma client singleton — factory prisma bundle.
 * Import `{ prisma }` from `@/lib/db` everywhere; never `new PrismaClient()`
 * in app code (it leaks connections on hot-reload).
 */
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
