/**
 * Database seed — factory prisma bundle.
 * Runs on first deploy (package.json "prisma": { "seed": "npx tsx prisma/seed.ts" }).
 * Add project-specific seed data inside main(), below the admin seed.
 */
import { PrismaClient } from '@prisma/client';
import { seedAdmin } from './seed-admin';

const prisma = new PrismaClient();

async function main() {
  await seedAdmin(prisma);

  // ── Project seed data goes below (added during build) ──────────────────────
}

main()
  .catch((e) => {
    console.error('[seed] failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
