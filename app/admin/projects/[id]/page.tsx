import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeliverableRow, ProjectEditor } from '@/components/projects/project-editors';
import { Badge, Card, Empty, PageTitle, People, Progress } from '@/components/ui';
import { ACCOUNT_URL, B } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { activeEmployees, clientOf, indexes, progressOf } from '@/lib/metrics';
import { fmtDate, inr, todayIST } from '@/lib/util';

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const snap = await getSnapshot();
  const p = snap.projects.find((x) => x.id === id);
  if (!p) notFound();
  const idx = indexes(snap);
  const client = clientOf(p, idx);
  const pr = progressOf(p);
  const today = todayIST();
  const employees = activeEmployees(snap.core.employees).map((e) => ({ id: e.id, name: e.name })).sort((a, b) => a.name.localeCompare(b.name));
  const name = (eid: string) => idx.employeeById.get(eid)?.name || '';
  const team = [...new Set([...p.teamIds, ...p.deliverables.flatMap((d) => d.assigneeIds)])].map(name).filter(Boolean);
  const work = snap.work.rows.filter((r) => r.projectIds.includes(p.id)).sort((a, b) => b.workDate.localeCompare(a.workDate));
  const pays = snap.extra.payments.filter((x) => x.projectIds.includes(p.id));
  return (
    <div className="space-y-6">
      {sp.created && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Project created in Monday with {p.deliverables.length} deliverables.</p>}
      <PageTitle
        title={p.name}
        sub={<>{p.pid} · {p.category} · {client ? <Link className="link" href={`/admin/clients/${client.id}`}>{client.name}</Link> : 'no client linked'}</>}
        action={<a className="btn-ghost" href={`${ACCOUNT_URL}/boards/${B.projects}/pulses/${p.id}`} target="_blank" rel="noreferrer">Open in Monday</a>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Progress" className="lg:col-span-1">
          <Progress pct={pr.pct} label={`${pr.done} of ${pr.total} approved`} tone={pr.overdue ? 'amber' : 'brand'} />
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500">Status</dt><dd><Badge>{p.status}</Badge></dd></div>
            <div><dt className="text-xs text-slate-500">Payment</dt><dd>{p.payStatus ? <Badge>{p.payStatus}</Badge> : '–'}</dd></div>
            <div><dt className="text-xs text-slate-500">To verify</dt><dd>{pr.submitted}</dd></div>
            <div><dt className="text-xs text-slate-500">Overdue</dt><dd className={pr.overdue ? 'font-medium text-red-600' : ''}>{pr.overdue}</dd></div>
            <div><dt className="text-xs text-slate-500">Start</dt><dd>{fmtDate(p.start)}</dd></div>
            <div><dt className="text-xs text-slate-500">Deadline</dt><dd>{fmtDate(p.deadline)}</dd></div>
          </dl>
          <div className="mt-4"><div className="mb-1 text-xs text-slate-500">Team</div><People names={team} /></div>
        </Card>
        <Card title="Project details" className="lg:col-span-2">
          <ProjectEditor p={{ id: p.id, status: p.status, payStatus: p.payStatus, start: p.start, deadline: p.deadline, renewal: p.renewal, liveLink: p.liveLink, scope: p.scope }} />
        </Card>
      </div>

      <Card title={`Deliverables (${p.deliverables.length})`} pad={false}>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[760px]">
            <thead><tr><th>Deliverable</th><th>Assigned to</th><th className="w-36">Due</th><th className="w-36">Status</th><th className="w-16" /></tr></thead>
            <tbody>
              {p.deliverables.map((d) => (
                <DeliverableRow
                  key={d.id} projectId={p.id} employees={employees}
                  d={{ id: d.id, name: d.name, taskId: d.taskId, workType: d.workType, status: d.status, due: d.due, assignee: d.assigneeIds[0] || '', late: !!d.due && d.due < today && !['Approved', 'Cancelled'].includes(d.status) }}
                />
              ))}
            </tbody>
          </table>
          {!p.deliverables.length && <Empty>No deliverables on this project.</Empty>}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Work submitted (${work.length})`} pad={false}>
          <div className="max-h-96 overflow-y-auto">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Work</th><th>By</th><th>Status</th></tr></thead>
              <tbody>
                {work.slice(0, 80).map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{fmtDate(r.workDate)}</td>
                    <td className="max-w-[220px] truncate">{r.link ? <a className="link" href={r.link} target="_blank" rel="noreferrer">{r.name}</a> : r.name}</td>
                    <td className="whitespace-nowrap">{r.employeeIds.map(name).join(', ') || r.empName}</td>
                    <td><Badge>{r.status || '–'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!work.length && <Empty>No work submitted yet.</Empty>}
          </div>
        </Card>
        <Card title="Payments for this project" action={<Link className="text-xs link" href={`/admin/accounts?client=${client?.id || ''}&project=${p.id}`}>Record payment</Link>}>
          {pays.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {pays.map((x) => (
                <li key={x.id} className="flex justify-between py-2"><span>{fmtDate(x.date)} · {x.pid} · {x.mode || '–'}</span><span className="font-medium">{inr(x.amount)}</span></li>
              ))}
            </ul>
          ) : (
            <Empty>No payments recorded.</Empty>
          )}
        </Card>
      </div>
    </div>
  );
}
