import { CheckCircle2, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AddForm, ArchiveButton, ItemEditor } from '@/components/crm/editor';
import { CategoryForm, DeliverableRow } from '@/components/projects/project-editors';
import { addDeliverable, changeCategory } from '@/lib/crud';
import { FIELDS } from '@/lib/fields';
import { getRecord, relOptions } from '@/lib/records';
import { Badge, Card, Empty, PageTitle, People, Progress } from '@/components/ui';
import { ACCOUNT_URL, B, CATEGORIES } from '@/lib/config';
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
  const employees = activeEmployees(snap.core.employees)
    .map((e) => ({ id: e.id, name: e.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const name = (eid: string) => idx.employeeById.get(eid)?.name || '';
  const team = [...new Set([...p.teamIds, ...p.deliverables.flatMap((d) => d.assigneeIds)])].map(name).filter(Boolean);
  const work = snap.work.rows.filter((r) => r.projectIds.includes(p.id)).sort((a, b) => b.workDate.localeCompare(a.workDate));
  const pays = snap.extra.payments.filter((x) => x.projectIds.includes(p.id));

  return (
    <div className="space-y-6">
      {sp.created && (
        <div className="animate-enter flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Project created in Monday with {p.deliverables.length} deliverables.</span>
        </div>
      )}
      <PageTitle
        title={p.name}
        sub={
          <>
            <span className="font-mono">{p.pid}</span> · {p.category} ·{' '}
            {client ? (
              <Link className="link" href={`/admin/clients/${client.id}`}>
                {client.name}
              </Link>
            ) : (
              'no client linked'
            )}
          </>
        }
        action={
          <a className="btn-ghost" href={`${ACCOUNT_URL}/boards/${B.projects}/pulses/${p.id}`} target="_blank" rel="noreferrer">
            <span>Open in Monday</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Progress" className="lg:col-span-1">
          <Progress pct={pr.pct} label={`${pr.done} of ${pr.total} approved`} tone={pr.overdue ? 'amber' : 'brand'} />
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="mb-1 text-xs font-medium text-[#5c76a3]">Status</dt>
              <dd><Badge>{p.status}</Badge></dd>
            </div>
            <div>
              <dt className="mb-1 text-xs font-medium text-[#5c76a3]">Payment</dt>
              <dd>{p.payStatus ? <Badge>{p.payStatus}</Badge> : <span className="text-[#8ba2c7]">–</span>}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#5c76a3]">To verify</dt>
              <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#0f2557]">{pr.submitted}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#5c76a3]">Overdue</dt>
              <dd className={`mt-0.5 font-mono font-semibold tabular-nums ${pr.overdue ? 'text-red-600' : 'text-[#0f2557]'}`}>{pr.overdue}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#5c76a3]">Start</dt>
              <dd className="mt-0.5 font-mono text-xs text-[#152647]">{fmtDate(p.start)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#5c76a3]">Deadline</dt>
              <dd className="mt-0.5 font-mono text-xs text-[#152647]">{fmtDate(p.deadline)}</dd>
            </div>
          </dl>
          <div className="mt-5 border-t border-[#edf3fc] pt-4">
            <div className="mb-2 text-xs font-medium text-[#5c76a3]">Team</div>
            <People names={team} />
          </div>
        </Card>
        <Card title="Project details" className="lg:col-span-2">
          <ItemEditor board="projects" itemId={p.id} fields={FIELDS.projects} values={getRecord('projects', p.id, snap)!.values} options={relOptions(snap)} />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-[#edf3fc] pt-4">
            <CategoryForm projectId={p.id} current={p.productId} categories={CATEGORIES.map((c) => ({ productId: c.productId, name: c.name }))} action={changeCategory.bind(null, p.id)} />
            <ArchiveButton board="projects" itemId={p.id} what={`project “${p.name}” and its deliverables`} after="/admin/projects" />
          </div>
        </Card>
      </div>

      <Card title={`Deliverables (${p.deliverables.length})`} pad={false}>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[760px]">
            <thead>
              <tr>
                <th>Deliverable</th>
                <th>Assigned to</th>
                <th className="w-36">Due</th>
                <th className="w-36">Status</th>
                <th className="w-16" />
                <th className="w-24" />
              </tr>
            </thead>
            <tbody>
              {p.deliverables.map((d) => (
                <DeliverableRow
                  key={d.id}
                  projectId={p.id}
                  employees={employees}
                  d={{
                    id: d.id,
                    name: d.name,
                    taskId: d.taskId,
                    workType: d.workType,
                    status: d.status,
                    due: d.due,
                    assignee: d.assigneeIds[0] || '',
                    late: !!d.due && d.due < today && !['Approved', 'Cancelled'].includes(d.status),
                  }}
                />
              ))}
            </tbody>
          </table>
          {!p.deliverables.length && <Empty>No deliverables on this project.</Empty>}
        </div>
        <details className="border-t border-[#edf3fc] p-4">
          <summary className="cursor-pointer text-sm font-medium text-[#35507c]">+ Add a deliverable</summary>
          <div className="mt-3">
            <AddForm action={addDeliverable.bind(null, p.id)} fields={FIELDS.deliverables.filter((f) => ['name', 'workType', 'assignee', 'due', 'notes'].includes(f.key))} options={relOptions(snap)} cols={4} label="Add deliverable" />
          </div>
        </details>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Work submitted (${work.length})`} pad={false}>
          <div className="max-h-96 overflow-y-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Work</th>
                  <th>By</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {work.slice(0, 80).map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{fmtDate(r.workDate)}</td>
                    <td className="max-w-[220px] truncate">
                      <Link className="hover:text-brand-700" href={`/admin/item/worklog/${r.id}`}>{r.name}</Link>
                    </td>
                    <td className="whitespace-nowrap text-xs text-[#4b648f]">{r.employeeIds.map(name).join(', ') || r.empName}</td>
                    <td><Badge>{r.status || '–'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!work.length && <Empty>No work submitted yet.</Empty>}
          </div>
        </Card>
        <Card
          title="Payments for this project"
          action={
            <Link className="text-xs link" href={`/admin/accounts?client=${client?.id || ''}&project=${p.id}`}>
              Record payment
            </Link>
          }
        >
          {pays.length ? (
            <ul className="divide-y divide-[#edf3fc] text-sm">
              {pays.map((x) => (
                <li key={x.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <span className="text-[#4b648f]">
                    <span className="font-mono text-xs">{fmtDate(x.date)}</span> · <span className="font-mono text-xs">{x.pid}</span> · {x.mode || '–'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#0b1f44]">{inr(x.amount)}</span>
                </li>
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
