import { ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { RemindersPanel } from '@/components/dash/reminders-panel';
import { RunningProjects, type RunningRow } from '@/components/dash/running-projects';
import { Badge, Bars, Card, Empty, PageTitle, People, Progress, Stat } from '@/components/ui';
import { CATEGORIES } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { aiProgress, clientOf, dashboard, progressOf } from '@/lib/metrics';
import { dueItems } from '@/lib/reminders';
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
        id: p.id,
        name: p.name,
        pid: p.pid,
        category: p.category,
        client: clientOf(p, idx)?.name || '',
        status: p.status,
        deadline: p.deadline,
        deadlineText: fmtDate(p.deadline),
        late: !!p.deadline && p.deadline < d.today,
        ...pr,
        team,
      };
    })
    .sort((a, b) => b.overdue - a.overdue || (a.deadline || '9999').localeCompare(b.deadline || '9999'));

  const verifyBy = new Map<string, number>();
  for (const r of d.toVerify) verifyBy.set(r.empName || '–', (verifyBy.get(r.empName || '–') || 0) + 1);
  const net = d.thisMonth.received - d.thisMonth.payouts - d.thisMonth.expenses;

  return (
    <div className="space-y-6">
      <PageTitle
        title="Dashboard"
        sub={`${fmtDate(d.today)} · ${monthName(d.month)}`}
        action={
          <Link href="/admin/projects/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>New project</span>
          </Link>
        }
      />

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
        <div className="animate-enter stagger-1">
          <Stat
            label="Running projects"
            value={d.running.length}
            sub={`${d.notStarted.length} not started yet`}
            href="/admin/projects?status=Running"
            tone="blue"
          />
        </div>
        <div className="animate-enter stagger-2">
          <Stat
            label="Overdue deliverables"
            value={d.overdue.length}
            sub="past their due date"
            tone={d.overdue.length ? 'red' : 'green'}
            href="#overdue"
          />
        </div>
        <div className="animate-enter stagger-3">
          <Stat
            label="Active clients"
            value={d.activeClients.length}
            sub="open project, work or payment"
            href="#clients"
          />
        </div>
        <div className="animate-enter stagger-4">
          <Stat
            label="Work to verify"
            value={d.toVerify.length}
            sub="submitted, waiting review"
            tone={d.toVerify.length ? 'amber' : 'slate'}
            href="/admin/verify"
          />
        </div>
        <div className="animate-enter stagger-5">
          <Stat
            label="Approved, unpaid"
            value={inr(d.unpaidTotal)}
            sub="owed to the team"
            href="/admin/accounts"
          />
        </div>
        <div className="animate-enter stagger-6">
          <Stat
            label={`Received in ${monthName(d.month).split(' ')[0]}`}
            value={inr(d.thisMonth.received)}
            sub={`net ${inr(net)} after payouts`}
            tone="green"
            href="/admin/accounts"
          />
        </div>
      </div>

      {/* Main Split: Running Projects + Review & Accounts */}
      <RemindersPanel r={dueItems(snap)} />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card
          title="Running projects"
          className="xl:col-span-2"
          action={
            <Link href="/admin/projects" className="inline-flex items-center gap-1 text-xs link">
              <span>All projects</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          <RunningProjects rows={runningRows} categories={CATEGORIES.map((c) => c.name)} />
        </Card>

        <div className="space-y-6">
          <Card
            title="Waiting for your review"
            action={
              <Link href="/admin/verify" className="inline-flex items-center gap-1 text-xs link">
                <span>Verify</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            {d.toVerify.length ? (
              <ul className="divide-y divide-[#eef4fc] text-sm">
                {[...verifyBy.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .map(([name, n]) => (
                    <li key={name} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                      <span className="font-medium text-[#152647]">{name}</span>
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-brand-700">
                        {n}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <Empty>Nothing waiting. All submitted work is reviewed.</Empty>
            )}
          </Card>

          <Card
            title={`Accounts · ${monthName(d.month)}`}
            action={
              <Link href="/admin/accounts" className="inline-flex items-center gap-1 text-xs link">
                <span>Accounts</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            <dl className="mb-4 grid grid-cols-3 divide-x divide-[#e2ecfa] rounded-lg border border-[#e6effd] bg-[#f7faff] py-2.5 text-center">
              <div className="px-2">
                <dt className="text-[11px] font-medium text-[#5c76a3]">In</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-brand-700">{inr(d.thisMonth.received)}</dd>
              </div>
              <div className="px-2">
                <dt className="text-[11px] font-medium text-[#5c76a3]">Payouts</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0f2557]">{inr(d.thisMonth.payouts)}</dd>
              </div>
              <div className="px-2">
                <dt className="text-[11px] font-medium text-[#5c76a3]">Expenses</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0f2557]">{inr(d.thisMonth.expenses)}</dd>
              </div>
            </dl>
            <Bars data={d.months.map((m) => ({ label: monthName(m.key).split(' ')[0], a: m.received, b: m.payouts + m.expenses }))} />
            {d.pendingPay.length > 0 && (
              <p className="mt-3.5 border-t border-[#edf3fc] pt-3 text-xs text-[#4b648f]">
                <span className="font-semibold text-red-600">{d.pendingPay.length} open projects</span> still have payment Pending or Partly paid.
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* Team Work Status Table */}
      <Card
        title="Team work status"
        action={
          <Link href="/admin/team" className="inline-flex items-center gap-1 text-xs link">
            <span>Manage team</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        }
        pad={false}
      >
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Person</th>
                <th>Role</th>
                <th className="w-48">Today vs daily limit</th>
                <th className="text-right">This month</th>
                <th className="text-right">To verify</th>
                <th className="text-right">Rework</th>
                <th className="text-right">Open tasks</th>
                <th className="text-right">Overdue</th>
                <th className="text-right">Unpaid</th>
              </tr>
            </thead>
            <tbody>
              {d.team
                .sort((a, b) => b.month - a.month)
                .map((t) => (
                  <tr key={t.e.id}>
                    <td className="font-semibold text-[#0f2557]">{t.e.name}</td>
                    <td className="text-xs text-[#54709e]">{t.e.type || '–'}</td>
                    <td>
                      {t.e.dailyLimit ? (
                        <Progress
                          pct={pct(t.today, t.e.dailyLimit)}
                          label={`${t.today}/${t.e.dailyLimit}`}
                          tone={t.today >= t.e.dailyLimit ? 'green' : 'brand'}
                          thin
                        />
                      ) : (
                        <span className="text-xs text-[#6c86b0]">{t.today} today · no limit</span>
                      )}
                    </td>
                    <td className="text-right font-mono tabular-nums">{t.month}</td>
                    <td className="text-right font-mono tabular-nums">{t.toVerify || '–'}</td>
                    <td className={`text-right font-mono tabular-nums ${t.rework ? 'font-semibold text-red-600' : 'text-[#8aa2c8]'}`}>
                      {t.rework || '–'}
                    </td>
                    <td className="text-right font-mono tabular-nums">{t.open || '–'}</td>
                    <td className={`text-right font-mono tabular-nums ${t.overdue ? 'font-semibold text-red-600' : 'text-[#8aa2c8]'}`}>
                      {t.overdue || '–'}
                    </td>
                    <td className="text-right font-mono tabular-nums font-medium">{t.unpaid ? inr(t.unpaid) : '–'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Active Clients + Overdue Deliverables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title={`Active clients · ${monthName(d.month)}`}
          action={<span className="font-mono text-xs text-[#5d77a3]">{d.activeClients.length} clients</span>}
          pad={false}
        >
          <div id="clients" className="max-h-96 overflow-y-auto">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Client</th>
                  <th className="text-right">Open</th>
                  <th className="text-right">Work</th>
                  <th className="text-right">Paid</th>
                </tr>
              </thead>
              <tbody>
                {d.activeClients.slice(0, 60).map((a) => (
                  <tr key={a.client.id}>
                    <td>
                      <Link href={`/admin/clients/${a.client.id}`} className="link">
                        {a.client.name}
                      </Link>
                    </td>
                    <td className="text-right font-mono tabular-nums">{a.open || '–'}</td>
                    <td className="text-right font-mono tabular-nums">{a.work || '–'}</td>
                    <td className="text-right font-mono tabular-nums font-medium">{a.paid ? inr(a.paid) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!d.activeClients.length && <Empty>No client activity yet this month.</Empty>}
          </div>
        </Card>

        <Card
          title="Overdue deliverables"
          action={<span className="font-mono text-xs text-[#5d77a3]">{d.overdue.length} total</span>}
        >
          <div id="overdue" className="max-h-96 overflow-y-auto">
            {d.overdue.length ? (
              <ul className="divide-y divide-[#edf3fc] text-sm">
                {d.overdue.slice(0, 40).map(({ d: x, p }) => (
                  <li key={x.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link href={`/admin/projects/${p.id}`} className="block truncate font-semibold text-[#0f2557] hover:text-brand-700">
                        {x.name}
                      </Link>
                      <div className="mt-0.5 truncate text-xs text-[#5d77a3]">
                        {p.name} · {x.assigneeIds.map(empName).join(', ') || 'Unassigned'}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="mb-1 font-mono text-xs font-medium text-red-600">due {fmtDate(x.due)}</div>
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

      {/* Bottom 3-Column Row: AI Works, Ad Leads, Renewals */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          title="AI Works"
          action={
            <Link href="/admin/ai" className="inline-flex items-center gap-1 text-xs link">
              <span>Open</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          }
        >
          {snap.extra.ai.length ? (
            <ul className="divide-y divide-[#edf3fc]">
              {snap.extra.ai
                .filter((m) => m.stage !== 'Dropped')
                .map((m) => {
                  const p = aiProgress(m);
                  return (
                    <li key={m.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-semibold text-[#0f2557]">{m.name}</span>
                        <Badge>{m.stage}</Badge>
                      </div>
                      <Progress pct={p.pct} label={`${p.done}/${p.total}`} thin />
                      <div className="mt-2 flex items-center justify-between text-xs text-[#5d77a3]">
                        <People names={[...new Set([...m.leadIds, ...m.teamIds])].map(empName).filter(Boolean)} />
                        <span className="font-mono font-medium tabular-nums text-[#152647]">{m.amount ? inr(m.amount) : ''}</span>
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
          <div className="mb-4 flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-bold tracking-tight tabular-nums text-brand-700">{d.leadsWeek.length}</span>
            <span className="text-sm text-[#54709e]">new this week · {snap.extra.leads.length} total</span>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#edf3fc] pt-3.5 text-sm">
            {Object.entries(d.leadStatus)
              .sort((a, b) => b[1] - a[1])
              .map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-0.5">
                  <dt className="text-xs text-[#54709e]">{k}</dt>
                  <dd className="font-mono text-xs font-semibold tabular-nums text-[#0f2557]">{v}</dd>
                </div>
              ))}
          </dl>
          {d.followUps.length > 0 && (
            <p className="mt-4 border-t border-[#edf3fc] pt-3 text-xs font-medium text-red-600">
              {d.followUps.length} follow-ups due today or earlier
            </p>
          )}
        </Card>

        <Card title="Renewals in the next 30 days">
          {d.renewals.length ? (
            <ul className="divide-y divide-[#edf3fc] text-sm">
              {d.renewals.slice(0, 12).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <Link href={`/admin/projects/${p.id}`} className="truncate font-medium text-[#152647] hover:text-brand-700">
                    {p.name}
                  </Link>
                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      p.renewal < d.today ? 'font-semibold text-red-600' : 'text-[#5d77a3]'
                    }`}
                  >
                    {fmtDate(p.renewal)}
                  </span>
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
