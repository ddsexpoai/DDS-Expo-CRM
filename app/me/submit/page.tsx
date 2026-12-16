import Link from 'next/link';
import { SubmitForm } from '@/components/me/submit-form';
import { PageTitle } from '@/components/ui';
import { requireMember } from '@/lib/auth';
import { getSnapshot } from '@/lib/data';
import { memberTaskOptions, otherProjectOptions } from '@/lib/member';

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ as?: string; task?: string }> }) {
  const sp = await searchParams;
  const { employee: me, isAdmin } = await requireMember(sp.as);
  if (!me) {
    return (
      <div className="card max-w-md p-6 text-sm">
        Choose the person first on <Link className="link" href="/me">Work for a person</Link>.
      </div>
    );
  }
  const snap = await getSnapshot();
  return (
    <div className="max-w-3xl">
      <PageTitle title={isAdmin ? `Add work for ${me.name}` : 'Submit work'} sub="Saved straight to the Work Log in Monday, linked to the project and deliverable" />
      <SubmitForm tasks={memberTaskOptions(me, snap)} projects={otherProjectOptions(snap)} preset={sp.task} as={isAdmin ? me.id : undefined} />
    </div>
  );
}
