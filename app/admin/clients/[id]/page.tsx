import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Badge, Card, Empty, PageTitle, Progress } from '@/components/ui';
import { ACCOUNT_URL, B } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { indexes, isReceived, progressOf } from '@/lib/metrics';
import { fmtDate, inr } from '@/lib/util';

export default async function ClientPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const snap = await getSnapshot();
  const c = snap.core.clients.find((x) => x.id === id);
  if (!c) notFound();
  const idx = indexes(snap);
  const projects = (idx.projectsByClient.get(c.id) || []).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const pays = snap.extra.payments.filter((p) => p.clientIds.includes(c.id) || p.projectIds.some((x) => projects.some((pp) => pp.id === x)));
  const paid = pays.filter(isReceived).reduce((t, p) => t + p.amount, 0);
  const leads = snap.extra.leads.filter((l) => l.clientIds.includes(c.id));
  return (
    <div className="space-y-6">
      {sp.created && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Client added to Monday.</p>}
      <PageTitle
        title={c.name}
        sub={[c.cid, c.contact, c.phone, c.city, c.businessType].filter(Boolean).join(' · ')}
        action={
          <div className="flex gap-2">
            <a className="btn-ghost" href={`${ACCOUNT_URL}/boards/${B.clients}/pulses/${c.id}`} target="_blank" rel="noreferrer">Open in Monday</a>
            <Link className="btn-primary" href={`/admin/projects/new?client=${c.id}`}>+ New project for {c.name.split(' ')[0]}</Link>
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card p-4"><div className="text-xs text-slate-500">Projects</div><div className="text-xl font-semibold">{projects.length}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Open now</div><div className="text-xl font-semibold">{projects.filter((p) => ['Running', 'Not started', 'On hold'].includes(p.status)).length}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Paid so far</div><div className="text-xl font-semibold text-emerald-600">{inr(paid)}</div></div>
        <div className="card p-4"><div className="text-xs text-slate-500">Client since</div><div className="text-xl font-semibold">{fmtDate(c.since || c.createdAt)}</div></div>
      </div>
      <Card title="Projects (client history)" pad={false}>
        <table className="tbl">
          <thead><tr><th>Project</th><th>Category</th><th>Status</th><th className="w-48">Progress</th><th>Start</th></tr></thead>
          <tbody>
            {projects.map((p) => {
              const pr = progressOf(p);
              return (
                <tr key={p.id}>
                  <td><Link className="link" href={`/admin/projects/${p.id}`}>{p.name}</Link><div className="text-xs text-slate-500">{p.pid}</div></td>
                  <td>{p.category}</td>
                  <td><Badge>{p.status}</Badge></td>
                  <td><Progress pct={pr.pct} label={`${pr.done}/${pr.total}`} thin /></td>
                  <td className="whitespace-nowrap">{fmtDate(p.start)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!projects.length && <Empty>No projects yet.</Empty>}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Payments">
          {pays.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {pays.sort((a, b) => b.date.localeCompare(a.date)).map((x) => (
                <li key={x.id} className="flex justify-between py-2"><span>{fmtDate(x.date)} · {x.pid} · {x.type}</span><span className="font-medium">{inr(x.amount)}</span></li>
              ))}
            </ul>
          ) : (
            <Empty>No payments recorded.</Empty>
          )}
        </Card>
        <Card title={`Ad leads (${leads.length})`}>
          {leads.length ? (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto text-sm">
              {leads.sort((a, b) => b.date.localeCompare(a.date)).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate">{l.name}<span className="ml-2 text-xs text-slate-500">{fmtDate(l.date)} · {l.source}</span></span>
                  <Badge>{l.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No ad leads for this client.</Empty>
          )}
        </Card>
      </div>
    </div>
  );
}
