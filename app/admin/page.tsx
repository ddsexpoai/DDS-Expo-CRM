import Link from 'next/link';
import { RunningProjects, type RunningRow } from '@/components/dash/running-projects';
import { Badge, Bars, Card, Empty, PageTitle, People, Progress, Stat } from '@/components/ui';
import { CATEGORIES } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { aiProgress, clientOf, dashboard, progressOf } from '@/lib/metrics';
import { fmtDate, inr, monthName, pct } from '@/lib/util';

export default async function Dashboard() {
  const snap = await getSnapshot();
  const d = dashboard(snap);
  const { idx } = d;
  const empName = (id: string) => idx.employeeById.get(id)?.name || '';

  const runningRows: RunningRow[] = d.open
    .map((p) => {
      const pr = progressOf(p);
      const team = [...new Set([...p.teamIds, ...p.deliverables.flatMap((x) => x.assigneeIds)])].map(empName).filter(Boolean);
      return {
        id: p.id, name: p.name, pid: p.pid, category: p.category, client: clientOf(p, idx)?.name || '', status: p.status,
        deadline: p.deadline, deadlineText: fmtDate(p.deadline), late: !!p.deadline && p.deadline < d.today, ...pr, team,
      };
    })
    .sort((a, b) => b.overdue - a.overdue || (a.deadline || '9999').localeCompare(b.deadline || '9999'));

  const verifyBy = new Map<string, number>();
  for (const r of d.toVerify) verifyBy.set(r.empName || '–', (verifyBy.get(r.empName || '–') || 0) + 1);
  const net = d.thisMonth.received - d.thisMonth.payouts - d.thisMonth.expenses;

  return (
    <div className="space-y-6">
      <PageTitle title="Dashboard" sub={`${fmtDate(d.today)} · ${monthName(d.month)}`} action={<Link href="/admin/projects/new" className="btn-primary">+ New project</Link>} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Running projects" value={d.running.length} sub={`${d.notStarted.length} not started yet`} href="/admin/projects?status=Running" tone="blue" />
        <Stat label="Overdue deliverables" value={d.overdue.length} sub="past their due date" tone={d.overdue.length ? 'red' : 'green'} href="#overdue" />
        <Stat label="Active clients this month" value={d.activeClients.length} sub="open project, work or payment" href="#clients" />
        <Stat label="Work to verify" value={d.toVerify.length} sub="submitted, waiting for you" tone={d.toVerify.length ? 'amber' : 'slate'} href="/admin/verify" />
        <Stat label="Approved, unpaid" value={inr(d.unpaidTotal)} sub="owed to the team" href="/admin/accounts" />
        <Stat label={`Received in ${monthName(d.month).split(' ')[0]}`} value={inr(d.thisMonth.received)} sub={`net ${inr(net)} after payouts and expenses`} tone="green" href="/admin/accounts" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Running projects" className="xl:col-span-2" action={<Link href="/admin/projects" className="text-xs link">All projects</Link>}>
          <RunningProjects rows={runningRows} categories={CATEGORIES.map((c) => c.name)} />
        </Card>

        <div className="space-y-6">
          <Card title="Waiting for your review" action={<Link href="/admin/verify" className="text-xs link">Verify</Link>}>
            {d.toVerify.length ? (
              <ul className="space-y-2 text-sm">
                {[...verifyBy.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => (
                  <li key={name} className="flex justify-between"><span>{name}</span><span className="font-medium tabular-nums">{n}</span></li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing waiting. All submitted work is reviewed.</Empty>
            )}
          </Card>

          <Card title={`Accounts · ${monthName(d.month)}`} action={<Link href="/admin/accounts" className="text-xs link">Accounts</Link>}>
            <dl className="mb-4 grid grid-cols-3 gap-2 text-center">
              <div><dt className="text-xs text-slate-500">In</dt><dd className="font-semibold text-emerald-600">{inr(d.thisMonth.received)}</dd></div>
              <div><dt className="text-xs text-slate-500">Payouts</dt><dd className="font-semibold">{inr(d.thisMonth.payouts)}</dd></div>
              <div><dt className="text-xs text-slate-500">Expenses</dt><dd className="font-semibold">{inr(d.thisMonth.expenses)}</dd></div>
            </dl>
            <Bars data={d.months.map((m) => ({ label: monthName(m.key).split(' ')[0], a: m.received, b: m.payouts + m.expenses }))} />
            {d.pendingPay.length > 0 && (
              <p className="mt-3 text-xs text-slate-600">
                <span className="font-medium text-red-600">{d.pendingPay.length} open projects</span> still have payment Pending or Partly paid.
              </p>
            )}
          </Card>
        </div>
      </div>

      <Card title="Team work status" action={<Link href="/admin/team" className="text-xs link">Team</Link>} pad={false}>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Person</th><th>Type</th><th className="w-44">Today vs daily limit</th><th>This month</th><th>To verify</th><th>Rework</th><th>Open tasks</th><th>Overdue</th><th>Unpaid</th>
              </tr>
            </thead>
            <tbody>
              {d.team.sort((a, b) => b.month - a.month).map((t) => (
                <tr key={t.e.id}>
                  <td className="font-medium">{t.e.name}</td>
                  <td><Badge tone="slate">{t.e.type || '–'}</Badge></td>
                  <td>
                    {t.e.dailyLimit ? (
                      <Progress pct={pct(t.today, t.e.dailyLimit)} label={`${t.today}/${t.e.dailyLimit}`} tone={t.today >= t.e.dailyLimit ? 'green' : 'brand'} thin />
                    ) : (
                      <span className="text-xs text-slate-500">{t.today} today · no limit set</span>
                    )}
                  </td>
                  <td className="tabular-nums">{t.month}</td>
                  <td className="tabular-nums">{t.toVerify || '–'}</td>
                  <td className={`tabular-nums ${t.rework ? 'text-red-600' : ''}`}>{t.rework || '–'}</td>
                  <td className="tabular-nums">{t.open || '–'}</td>
                  <td className={`tabular-nums ${t.overdue ? 'font-medium text-red-600' : ''}`}>{t.overdue || '–'}</td>
                  <td className="tabular-nums">{t.unpaid ? inr(t.unpaid) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Active clients · ${monthName(d.month)}`} action={<span className="text-xs text-slate-500">{d.activeClients.length} clients</span>}>
          <div id="clients" className="max-h-96 overflow-y-auto">
            <table className="tbl">
              <thead><tr><th>Client</th><th>Open projects</th><th>Work this month</th><th>Paid this month</th></tr></thead>
              <tbody>
                {d.activeClients.slice(0, 60).map((a) => (
                  <tr key={a.client.id}>
                    <td><Link href={`/admin/clients/${a.client.id}`} className="link">{a.client.name}</Link></td>
                    <td className="tabular-nums">{a.open || '–'}</td>
                    <td className="tabular-nums">{a.work || '–'}</td>
                    <td className="tabular-nums">{a.paid ? inr(a.paid) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!d.activeClients.length && <Empty>No client activity yet this month.</Empty>}
          </div>
        </Card>

        <Card title="Overdue deliverables" action={<span className="text-xs text-slate-500">{d.overdue.length} in all</span>}>
          <div id="overdue" className="max-h-96 overflow-y-auto">
            {d.overdue.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {d.overdue.slice(0, 40).map(({ d: x, p }) => (
                  <li key={x.id} className="flex items-start justify-between gap-3 py-2">
                    <div className="min-w-0">
                      <Link href={`/admin/projects/${p.id}`} className="block truncate font-medium hover:text-brand-700">{x.name}</Link>
                      <div className="truncate text-xs text-slate-500">{p.name} · {x.assigneeIds.map(empName).join(', ') || 'not assigned'}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-xs font-medium text-red-600">due {fmtDate(x.due)}</div>
                      <Badge>{x.status}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Nothing overdue.</Empty>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="AI Works" action={<Link href="/admin/ai" className="text-xs link">Open</Link>}>
          {snap.extra.ai.length ? (
            <ul className="space-y-3">
              {snap.extra.ai.filter((m) => m.stage !== 'Dropped').map((m) => {
                const p = aiProgress(m);
                return (
                  <li key={m.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium">{m.name}</span>
                      <Badge>{m.stage}</Badge>
                    </div>
                    <Progress pct={p.pct} label={`${p.done}/${p.total}`} thin />
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                      <People names={[...new Set([...m.leadIds, ...m.teamIds])].map(empName).filter(Boolean)} />
                      <span>{m.amount ? inr(m.amount) : ''}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>No AI modules yet. Add the first one on AI Works.</Empty>
          )}
        </Card>

        <Card title="Ad leads">
          <div className="mb-3 flex items-baseline gap-2">
            <span className="text-2xl font-semibold">{d.leadsWeek.length}</span>
            <span className="text-sm text-slate-500">new this week · {snap.extra.leads.length} in all</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(d.leadStatus).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <Badge key={k}>{`${k} ${v}`}</Badge>
            ))}
          </div>
          {d.followUps.length > 0 && <p className="mt-3 text-sm text-red-600">{d.followUps.length} follow-ups due today or earlier</p>}
        </Card>

        <Card title="Renewals in the next 30 days">
          {d.renewals.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {d.renewals.slice(0, 12).map((p) => (
                <li key={p.id} className="flex justify-between gap-3 py-2">
                  <Link href={`/admin/projects/${p.id}`} className="truncate hover:text-brand-700">{p.name}</Link>
                  <span className={`shrink-0 text-xs ${p.renewal < d.today ? 'font-medium text-red-600' : 'text-slate-500'}`}>{fmtDate(p.renewal)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No renewals due.</Empty>
          )}
        </Card>
      </div>
    </div>
  );
}
