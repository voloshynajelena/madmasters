import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/session';
import { AdminSidebar } from '@/components/admin/sidebar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // A session without a role (someone who signed up through the public
  // Firebase API) is not staff and does not get the admin shell.
  const user = await requireRole();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-surface-muted">
      <AdminSidebar user={user} />
      <main className="lg:pl-64">
        <div className="p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
