import { Plus } from 'lucide-react';
import Link from 'next/link';
import { ProjectsTable, type ProjectRow } from '@/components/projects/projects-table';
import { PageTitle } from '@/components/ui';
import { CATEGORIES } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { clientOf, indexes, progressOf } from '@/lib/metrics';
import { fmtDate } from '@/lib/util';

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const rows: ProjectRow[] = snap.projects
    .map((p) => {
      const c = clientOf(p, idx);
      return {
        id: p.id,
        name: p.name,
        pid: p.pid,
        category: p.category,
        client: c?.name || '',
        clientId: c?.id || '',
        status: p.status,
        start: p.start,
        deadline: p.deadline,
        startText: fmtDate(p.start),
        deadlineText: fmtDate(p.deadline),
        payStatus: p.payStatus,
        ...progressOf(p),
      };
    })
    .sort((a, b) => (b.start || '').localeCompare(a.start || ''));

  return (
    <div>
      <PageTitle
        title="Projects"
        sub="Every project in 3. DDS Projects, newest first"
        action={
          <Link href="/admin/projects/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>New project</span>
          </Link>
        }
      />
      <ProjectsTable rows={rows} categories={CATEGORIES.map((c) => c.name)} initialStatus={sp.status || 'Open'} />
    </div>
  );
}
