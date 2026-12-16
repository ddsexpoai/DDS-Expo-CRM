import { redirect } from 'next/navigation';
import { Shell } from '@/components/shell';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
// the first load after a quiet spell reads all boards from monday (about 15 s)
export const maxDuration = 60;

export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect('/login');
  const admin = s.role === 'admin';
  const items = admin
    ? [{ href: '/admin', label: '← Back to admin' }, { href: '/me', label: 'Work for a person' }]
    : [{ href: '/me', label: 'My work' }, { href: '/me/submit', label: 'Submit work' }];
  return <Shell items={items} who={admin ? 'Admin' : s.name}>{children}</Shell>;
}
