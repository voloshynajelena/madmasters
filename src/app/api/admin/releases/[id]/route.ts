import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { Timestamp } from 'firebase-admin/firestore';
import { requireRole, STAFF_ROLES } from '@/lib/auth/session';

const verifyAdmin = () => requireRole(STAFF_ROLES);

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await verifyAdmin();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const db = getAdminDb();
    const docRef = db.collection('releases').doc(params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Release not found' }, { status: 404 });
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {
      ...body,
      updatedAt: Timestamp.now(),
      updatedBy: user.email || user.uid,
    };

    // Convert date string to Timestamp if present
    if (body.date) {
      updateData.date = Timestamp.fromDate(new Date(body.date));
    }

    await docRef.update(updateData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating release:', error);
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await verifyAdmin();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const db = getAdminDb();
    const docRef = db.collection('releases').doc(params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Release not found' }, { status: 404 });
    }

    await docRef.delete();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting release:', error);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
