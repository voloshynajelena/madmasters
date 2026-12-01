import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '@/lib/firebase/admin';
import type { DashboardTile } from '@/lib/dashboard-tiles';

/**
 * The shortcuts on the dashboard: one tile per project, straight to its URL.
 *
 * Reads the knowledge base rather than a second list of links, because a
 * second list is a list that goes stale. The logo, the live URL and the
 * sign-in hints are all already on the project; this endpoint only picks the
 * few fields a tile needs so that the dashboard does not download ten full
 * project documents — risks, decisions and all — to draw ten squares.
 *
 * Order lives in `settings/dashboard` as an array of project keys. Keeping it
 * off the projects themselves means a drag reorder is one write instead of
 * ten, and a project nobody has dragged yet simply falls to the end rather
 * than needing a migration to give it a number.
 */

async function verifyAdmin() {
  const sessionCookie = cookies().get('session')?.value;
  if (!sessionCookie) return null;
  try {
    return await getAdminAuth().verifySessionCookie(sessionCookie, true);
  } catch {
    return null;
  }
}

const ORDER_DOC = 'dashboard';

/** The first address that actually opens the thing, in order of usefulness. */
function liveUrl(data: Record<string, any>): string | undefined {
  const portfolio = data.portfolio ?? {};
  if (typeof portfolio.liveUrl === 'string' && portfolio.liveUrl) return portfolio.liveUrl;

  const prod = (data.environments ?? []).find(
    (e: any) => e?.type === 'PROD' && typeof e.url === 'string' && e.url
  );
  if (prod) return prod.url;

  const productUrls = data.productUrls ?? {};
  for (const v of Object.values(productUrls)) {
    if (typeof v === 'string' && /^https?:\/\//i.test(v)) return v;
  }

  const link = (data.links ?? []).find((l: any) => /^https?:\/\//i.test(l?.url ?? ''));
  return link?.url;
}

export async function GET() {
  const user = await verifyAdmin();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = getAdminDb();
  const [snapshot, orderDoc] = await Promise.all([
    db.collection('projects').get(),
    db.collection('settings').doc(ORDER_DOC).get(),
  ]);

  // Only what has been chosen. Twenty-five tiles is a list, not a set of
  // shortcuts, and the fifteen finished client sites belong in the knowledge
  // base rather than one click from the dashboard.
  const tiles: DashboardTile[] = snapshot.docs.filter(d => d.data().showOnDashboard === true).map(doc => {
    const data = doc.data();
    const portfolio = data.portfolio ?? {};
    return {
      key: data.key ?? doc.id,
      id: doc.id,
      name: data.name ?? data.key ?? doc.id,
      oneLiner: data.oneLiner,
      logo: portfolio.thumbnail,
      url: liveUrl(data),
      components: (data.components ?? []).map((c: any) => ({ kind: c.kind, name: c.name })),
      access: data.access,
      brandColor: data.brandColor,
      published: Boolean(portfolio.published && !portfolio.hidden),
    };
  });

  // Anything not in the saved order goes after it, alphabetically, so a newly
  // created project appears at the end rather than silently nowhere.
  const saved: string[] = orderDoc.data()?.tileOrder ?? [];
  const rank = new Map(saved.map((key, i) => [key, i]));
  tiles.sort((a, b) => {
    const ra = rank.get(a.key) ?? Number.MAX_SAFE_INTEGER;
    const rb = rank.get(b.key) ?? Number.MAX_SAFE_INTEGER;
    return ra - rb || a.name.localeCompare(b.name);
  });

  return NextResponse.json({ tiles });
}

const orderSchema = z.object({ tileOrder: z.array(z.string()).max(200) });

export async function PUT(request: NextRequest) {
  const user = await verifyAdmin();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = orderSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid order', detail: parsed.error.issues }, { status: 400 });
  }

  await getAdminDb()
    .collection('settings')
    .doc(ORDER_DOC)
    .set(
      { tileOrder: parsed.data.tileOrder, updatedBy: user.email ?? user.uid },
      // Merge: this document is shared with whatever else lands in dashboard
      // settings later, and a reorder should not wipe it.
      { merge: true }
    );

  return NextResponse.json({ ok: true });
}
