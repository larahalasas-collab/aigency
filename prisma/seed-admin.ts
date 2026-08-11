/**
 * Admin seed — factory auth bundle.
 * Upserts the workspace owner (admin) so the first deploy has a real,
 * email+password login. Called by prisma/seed.ts.
 *
 * Credentials mirror AUTH_BUNDLE.md and __factory/test-config.json byte-for-byte.
 */
import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const ADMIN_EMAIL = 'admin@aigency.com';
const ADMIN_PASSWORD = 'Admin@12345';

export async function seedAdmin(prisma: PrismaClient): Promise<void> {
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { passwordHash, role: 'admin', name: 'AI Gency Admin' },
    create: {
      email: ADMIN_EMAIL,
      passwordHash,
      name: 'AI Gency Admin',
      role: 'admin',
    },
  });
  console.log('[seed] admin user ready:', ADMIN_EMAIL);
}
