import { RefreshButton } from '@/components/refresh-button';
import { Shell } from '@/components/shell';
import { requireAdmin } from '@/lib/auth';
import { getSnapshot } from '@/lib/data';
import { dueItems } from '@/lib/reminders';

export const dynamic = 'force-dynamic';
// the first load after a quiet spell reads all boards from monday (about 15 s)
export const maxDuration = 60;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  let toVerify = 0;
  let late = 0;
  try {
    const snap = await getSnapshot();
    toVerify = snap.work.rows.filter((r) => r.status === 'Submitted').length;
    const due = dueItems(snap);
    late = due.overdue.length + due.dueToday.length;
  } catch {}
  const items = [
    { href: '/admin', label: 'Dashboard', heading: 'Overview' },
    { href: '/admin/reminders', label: 'Reminders', count: late },
    { href: '/admin/verify', label: 'Verify work', count: toVerify },
    { href: '/admin/check', label: 'Data check' },
    { href: '/admin/catalog', label: '1. Catalog', heading: 'CRM boards' },
    { href: '/admin/clients', label: '2. Clients' },
    { href: '/admin/projects', label: '3. Projects' },
    { href: '/admin/worklog', label: '4. Work Log' },
    { href: '/admin/employees', label: '5. Employees' },
    { href: '/admin/leads', label: '6. Ad Leads' },
    { href: '/admin/accounts', label: '7. Payments & Accounts' },
    { href: '/admin/ai', label: '8. AI Works' },
    { href: '/admin/settings', label: 'Settings', heading: 'More' },
    { href: '/me', label: 'Add work for someone' },
  ];
  return (
    <Shell items={items} who="Admin" extra={<RefreshButton />}>
      {children}
    </Shell>
  );
}
