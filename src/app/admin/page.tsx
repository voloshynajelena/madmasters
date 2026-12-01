import Link from 'next/link';
import { getAdminDb } from '@/lib/firebase/admin';
import { ProjectTiles } from '@/components/admin/dashboard/project-tiles';

/**
 * The admin dashboard.
 *
 * The shortcuts come first because that is what this page is opened for: to
 * get to a project. The counters below are a status line, not a menu — the
 * sidebar is the menu, and a second copy of it rendered as big squares was
 * costing the top of the screen for nothing.
 *
 * The counters used to be hard-coded zeroes, which is why every card read 0
 * no matter what was in the database. They are counted here, server-side,
 * with Firestore's aggregation query so that showing a number does not mean
 * downloading the documents behind it.
 */

export const dynamic = 'force-dynamic';

async function countOf(collection: string, where?: [string, FirebaseFirestore.WhereFilterOp, unknown]) {
  try {
    const base = getAdminDb().collection(collection);
    const query = where ? base.where(where[0], where[1], where[2]) : base;
    const snapshot = await query.count().get();
    return snapshot.data().count;
  } catch {
    // A collection that does not exist yet, or a transient read failure,
    // should leave a dash on a status line rather than break the page a
    // person came here to navigate from.
    return null;
  }
}

export default async function AdminDashboard() {
  const [projects, orders, messages, testimonials] = await Promise.all([
    countOf('projects'),
    countOf('orders', ['status', '==', 'new']),
    countOf('messages', ['status', '==', 'new']),
    countOf('testimonials'),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-8">Dashboard</h1>

      <ProjectTiles />

      <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Projects" count={projects} href="/admin/projects" description="Knowledge base" />
        <StatCard title="Orders" count={orders} href="/admin/orders" description="New inquiries" highlight={!!orders} />
        <StatCard title="Messages" count={messages} href="/admin/messages" description="Unread" />
        <StatCard title="Testimonials" count={testimonials} href="/admin/testimonials" description="Client quotes" />
      </div>
    </div>
  );
}

function StatCard({
  title,
  count,
  href,
  description,
  highlight,
}: {
  title: string;
  count: number | null;
  href: string;
  description: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`block p-4 rounded-xl transition-all hover:scale-[1.02] ${
        highlight
          ? 'bg-accent text-white border border-accent'
          : 'bg-surface hover:bg-surface-hover border border-border'
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <h3 className={`text-sm font-semibold ${highlight ? '' : 'text-foreground'}`}>{title}</h3>
        <span className={`text-xl font-bold ${highlight ? '' : 'text-accent'}`}>
          {count ?? '—'}
        </span>
      </div>
      <p className={`text-xs ${highlight ? 'text-white/80' : 'text-text-muted'}`}>{description}</p>
    </Link>
  );
}
