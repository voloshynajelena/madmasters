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
    const docRef = db.collection('promotions').doc(params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Promotion not found' }, { status: 404 });
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {
      ...body,
      updatedAt: Timestamp.now(),
      updatedBy: user.email || user.uid,
    };

    // Convert date strings to Timestamps if present
    if (body.startDate) {
      updateData.startDate = Timestamp.fromDate(new Date(body.startDate));
    }
    if (body.endDate) {
      updateData.endDate = Timestamp.fromDate(new Date(body.endDate));
    }

    await docRef.update(updateData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating promotion:', error);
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
    const docRef = db.collection('promotions').doc(params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Promotion not found' }, { status: 404 });
    }

    await docRef.delete();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting promotion:', error);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
