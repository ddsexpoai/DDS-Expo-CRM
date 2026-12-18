import { CheckCircle2, ExternalLink, Plus } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArchiveButton, ItemEditor, MoveGroup } from '@/components/crm/editor';
import { Badge, Card, Empty, PageTitle, Progress, Stat } from '@/components/ui';
import { FIELDS } from '@/lib/fields';
import { getRecord, relOptions } from '@/lib/records';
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
      {sp.created && (
        <div className="animate-enter flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Client added to Monday.</span>
        </div>
      )}
      <PageTitle
        title={c.name}
        sub={[c.cid, c.contact, c.phone, c.city, c.businessType].filter(Boolean).join(' · ')}
        action={
          <div className="flex flex-wrap gap-2">
            <a className="btn-ghost" href={`${ACCOUNT_URL}/boards/${B.clients}/pulses/${c.id}`} target="_blank" rel="noreferrer">
              <span>Open in Monday</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link className="btn-primary" href={`/admin/projects/new?client=${c.id}`}>
              <Plus className="h-4 w-4" />
              <span>New project for {c.name.split(' ')[0]}</span>
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="animate-enter stagger-1">
          <Stat label="Projects" value={projects.length} tone="blue" />
        </div>
        <div className="animate-enter stagger-2">
          <Stat label="Open now" value={projects.filter((p) => ['Running', 'Not started', 'On hold'].includes(p.status)).length} />
        </div>
        <div className="animate-enter stagger-3">
          <Stat label="Paid so far" value={inr(paid)} tone="green" />
        </div>
        <div className="animate-enter stagger-4">
          <Stat label="Client since" value={fmtDate(c.since || c.createdAt)} />
        </div>
      </div>
      <details className="card p-5">
        <summary className="cursor-pointer text-sm font-semibold">Edit client details</summary>
        <div className="mt-3 space-y-4">
          <ItemEditor board="clients" itemId={c.id} fields={FIELDS.clients} values={getRecord('clients', c.id, snap)!.values} options={relOptions(snap)} />
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[#edf3fc] pt-4">
            <MoveGroup board="clients" itemId={c.id} groups={getRecord('clients', c.id, snap)!.groups!} current={c.groupId} />
            <ArchiveButton board="clients" itemId={c.id} what={`client “${c.name}”`} after="/admin/clients" />
          </div>
        </div>
      </details>

      <Card title="Projects (client history)" pad={false}>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Project</th>
                <th>Category</th>
                <th>Status</th>
                <th className="w-48">Progress</th>
                <th>Start</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => {
                const pr = progressOf(p);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link className="link font-semibold" href={`/admin/projects/${p.id}`}>
                        {p.name}
                      </Link>
                      <div className="font-mono text-xs text-[#647da8]">{p.pid}</div>
                    </td>
                    <td className="text-xs text-[#4b648f]">{p.category}</td>
                    <td><Badge>{p.status}</Badge></td>
                    <td><Progress pct={pr.pct} label={`${pr.done}/${pr.total}`} thin /></td>
                    <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{fmtDate(p.start)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!projects.length && <Empty>No projects yet.</Empty>}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Payments">
          {pays.length ? (
            <ul className="divide-y divide-[#edf3fc] text-sm">
              {pays
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((x) => (
                  <li key={x.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                    <a className="text-[#4b648f] hover:text-brand-700" href={`/admin/item/payments/${x.id}`}>
                      <span className="font-mono text-xs">{fmtDate(x.date)}</span> · <span className="font-mono text-xs">{x.pid}</span> · {x.type}
                    </a>
                    <span className="font-mono font-semibold tabular-nums text-[#0b1f44]">{inr(x.amount)}</span>
                  </li>
                ))}
            </ul>
          ) : (
            <Empty>No payments recorded.</Empty>
          )}
        </Card>
        <Card title={`Ad leads (${leads.length})`}>
          {leads.length ? (
            <ul className="max-h-80 divide-y divide-[#edf3fc] overflow-y-auto text-sm">
              {leads
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <span className="truncate font-medium text-[#152647]">
                      <a className="hover:text-brand-700" href={`/admin/item/leads/${l.id}`}>{l.name}</a>
                      <span className="ml-2 text-xs font-normal text-[#5d77a3]">
                        {fmtDate(l.date)} · {l.source}
                      </span>
                    </span>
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
