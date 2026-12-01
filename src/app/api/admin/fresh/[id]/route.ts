import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';
import { requireRole, STAFF_ROLES } from '@/lib/auth/session';

const COLLECTION = 'freshWorks';

const verifySession = () => requireRole(STAFF_ROLES);

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await verifySession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = getAdminDb();
    const doc = await db.collection(COLLECTION).doc(params.id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ item: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error('Error fetching fresh work:', error);
    return NextResponse.json({ error: 'Failed to fetch fresh work' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await verifySession();
    if (!session || !['admin', 'editor'].includes(session.role || '')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = getAdminDb();
    const data = await req.json();

    const docRef = db.collection(COLLECTION).doc(params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const updateData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };

    // Remove id from update data if present
    delete updateData.id;

    await docRef.update(updateData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating fresh work:', error);
    return NextResponse.json({ error: 'Failed to update fresh work' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await verifySession();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = getAdminDb();
    await db.collection(COLLECTION).doc(params.id).delete();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting fresh work:', error);
    return NextResponse.json({ error: 'Failed to delete fresh work' }, { status: 500 });
  }
}
