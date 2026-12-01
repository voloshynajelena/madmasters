import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import { isAllowlistedAdmin, roleForNewUser } from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json();

    if (!idToken) {
      return NextResponse.json(
        { error: 'ID token is required' },
        { status: 400 }
      );
    }

    const auth = getAdminAuth();

    // Verify the ID token
    const decodedToken = await auth.verifyIdToken(idToken);

    // Decide access before issuing a cookie. Any valid Firebase token used to
    // become `admin` on first login, and the web API key that mints those
    // tokens is public.
    const db = getAdminDb();
    const userRef = db.collection('users').doc(decodedToken.uid);
    const userDoc = await userRef.get();

    let role: string | null | undefined = userDoc.data()?.role;
    if (isAllowlistedAdmin(decodedToken.email)) {
      // Repairs the document too, so /admin/users shows the truth.
      role = 'admin';
    }
    if (!userDoc.exists) {
      role ??= await roleForNewUser();
      await userRef.set({
        email: decodedToken.email,
        displayName: decodedToken.name || null,
        role,
        createdAt: new Date(),
        lastLoginAt: new Date(),
      });
    } else {
      await userRef.update({ lastLoginAt: new Date(), ...(role === 'admin' ? { role } : {}) });
    }

    if (!role) {
      return NextResponse.json(
        { error: 'This account has no access. Ask an admin to grant you a role.' },
        { status: 403 }
      );
    }

    // Create session cookie (5 days expiry)
    const expiresIn = 60 * 60 * 24 * 5 * 1000;
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn });

    cookies().set('session', sessionCookie, {
      maxAge: expiresIn / 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Session creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    );
  }
}
