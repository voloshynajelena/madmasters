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
    const role = userDoc.data()?.role as StaffRole | undefined;
    if (!role || !roles.includes(role)) return null;
    return { ...decoded, role };
  } catch {
    return null;
  }
}

/**
 * The role a user gets on first login, or null for none.
 *
 * Admin only for the very first account (an empty `users` collection — the
 * site's initial setup) or an address listed in ADMIN_EMAILS. Everyone else
 * starts without access until an admin assigns a role on /admin/users.
 */
export async function roleForNewUser(email: string | undefined): Promise<StaffRole | null> {
  const allow = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);
  if (email && allow.includes(email.toLowerCase())) return 'admin';

  const anyUser = await getAdminDb().collection('users').limit(1).get();
  return anyUser.empty ? 'admin' : null;
}
