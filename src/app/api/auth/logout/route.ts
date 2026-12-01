import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAdminAuth } from '@/lib/firebase/admin';

export async function POST() {
  const cookieStore = cookies();

  // Clearing the cookie only forgets it in this browser; a copied cookie
  // would stay valid for its full five days. Revoke it server-side too.
  const sessionCookie = cookieStore.get('session')?.value;
  if (sessionCookie) {
    try {
      const { uid } = await getAdminAuth().verifySessionCookie(sessionCookie);
      await getAdminAuth().revokeRefreshTokens(uid);
    } catch {
      // Already expired or revoked — nothing to do.
    }
  }

  // Clear the session cookie
  cookieStore.set('session', '', {
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });

  return NextResponse.json({ success: true });
}
