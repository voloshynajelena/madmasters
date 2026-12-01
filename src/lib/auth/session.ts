import 'server-only';
import { cookies } from 'next/headers';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';

export type StaffRole = 'admin' | 'editor' | 'copywriter';
export const STAFF_ROLES: readonly StaffRole[] = ['admin', 'editor', 'copywriter'];

export type StaffUser = DecodedIdToken & { role: StaffRole };

/**
 * The signed-in staff member, or null.
 *
 * A valid Firebase session is not enough: the Firebase web API key is public,
 * so anyone can create an Email/Password account and get a valid token. What
 * makes someone staff is a role on their `users` document, which only an
 * admin (or the bootstrap rule in `roleForNewUser`) can grant.
 *
 * This replaces ~30 copies of a `verifyAdmin` that mostly checked the session
 * alone, and two that granted `admin` to any first-time login.
 */
export async function requireRole(roles: readonly StaffRole[] = STAFF_ROLES): Promise<StaffUser | null> {
  const sessionCookie = cookies().get('session')?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
    const userDoc = await getAdminDb().collection('users').doc(decoded.uid).get();
    const role = isAllowlistedAdmin(decoded.email) ? 'admin' : (userDoc.data()?.role as StaffRole | undefined);
    if (!role || !roles.includes(role)) return null;
    return { ...decoded, role };
  } catch {
    return null;
  }
}

/**
 * Whether this address is listed in ADMIN_EMAILS (comma-separated).
 *
 * A listed address is admin whatever its `users` document says — missing,
 * without a role, or demoted. It is the way back in for the owner, so it
 * cannot depend on the very document it exists to repair. Safe because
 * Firebase allows one account per email: nobody else can register it.
 */
export function isAllowlistedAdmin(email: string | undefined): boolean {
  if (!email) return false;
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

/**
 * The role a user gets on first login, or null for none.
 *
 * Admin only for the very first account (an empty `users` collection — the
 * site's initial setup). Everyone else starts without access until an admin
 * assigns a role on /admin/users. ADMIN_EMAILS is handled by the caller.
 */
export async function roleForNewUser(): Promise<StaffRole | null> {
  const anyUser = await getAdminDb().collection('users').limit(1).get();
  return anyUser.empty ? 'admin' : null;
}
