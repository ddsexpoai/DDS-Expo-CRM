import { RefreshButton } from '@/components/refresh-button';
import { Shell } from '@/components/shell';
import { requireAdmin } from '@/lib/auth';
import { getWork } from '@/lib/data';

export const dynamic = 'force-dynamic';
// the first load after a quiet spell reads all boards from monday (about 15 s)
export const maxDuration = 60;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  let toVerify = 0;
  try {
    toVerify = (await getWork()).rows.filter((r) => r.status === 'Submitted').length;
  } catch {}
  const items = [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/projects', label: 'Projects' },
    { href: '/admin/clients', label: 'Clients' },
    { href: '/admin/verify', label: 'Verify work', count: toVerify },
    { href: '/admin/accounts', label: 'Accounts' },
    { href: '/admin/team', label: 'Team' },
    { href: '/admin/ai', label: 'AI Works' },
    { href: '/me', label: 'Add work for someone' },
  ];
  return (
    <Shell items={items} who="Admin" extra={<RefreshButton />}>
      {children}
    </Shell>
  );
}
