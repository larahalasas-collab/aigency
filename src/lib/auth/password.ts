/**
 * Password hashing — factory auth bundle.
 * Uses bcryptjs (pure-JS, no native build) so it works in the standalone image.
 */
import bcrypt from 'bcryptjs';

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}
