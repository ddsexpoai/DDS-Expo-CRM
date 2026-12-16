import { PaymentForms, type PayClient, type PayEmployee } from '@/components/accounts/payment-forms';
import { Badge, Bars, Card, Empty, PageTitle } from '@/components/ui';
import { getSnapshot } from '@/lib/data';
import { activeEmployees, dashboard, isExpense, isPayout, rowIsBy, unpaidOf } from '@/lib/metrics';
import { clientOptions } from '@/lib/options';
import { fmtDate, inr, monthName } from '@/lib/util';

export default async function AccountsPage({ searchParams }: { searchParams: Promise<{ client?: string; project?: string }> }) {
  const sp = await searchParams;
  const snap = await getSnapshot();
  const d = dashboard(snap);
  const opts = clientOptions(snap);
  const clients: PayClient[] = opts.map((c) => ({ ...c, projectList: (d.idx.projectsByClient.get(c.id) || []).map((p) => ({ id: p.id, name: p.name })) }));
  const employees: PayEmployee[] = activeEmployees(snap.core.employees).map((e) => ({
    id: e.id,
    name: e.name,
    unpaid: snap.work.rows.filter((r) => rowIsBy(r, e) && unpaidOf(r) > 0).map((r) => ({ id: r.id, name: r.name, date: fmtDate(r.workDate), pay: r.pay || 0 })),
  }));
  const recent = [...snap.extra.payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  const name = (p: (typeof recent)[number]) =>
    p.clientIds.map((x) => d.idx.clientById.get(x)?.name).find(Boolean) || p.employeeIds.map((x) => d.idx.employeeById.get(x)?.name).find(Boolean) || p.name;
  return (
    <div className="space-y-6">
      <PageTitle title="Accounts" sub="Every entry is saved to 7. DDS Payments & Accounts with a PAY ID" />
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="space-y-6 xl:col-span-3">
          <PaymentForms clients={clients} employees={employees} presetClient={sp.client} presetProject={sp.project} />
          <Card title="Recent entries" pad={false}>
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead><tr><th>Date</th><th>ID</th><th>Who</th><th>Type</th><th className="text-right">Amount</th></tr></thead>
                <tbody>
                  {recent.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap">{fmtDate(p.date)}</td>
                      <td className="text-xs text-slate-500">{p.pid}</td>
                      <td className="max-w-[200px] truncate">{name(p)}</td>
                      <td><Badge tone={isPayout(p) || isExpense(p) ? 'slate' : 'green'}>{p.type || '–'}</Badge></td>
                      <td className="text-right tabular-nums">{inr(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!recent.length && <Empty>No entries yet. Record the first payment above.</Empty>}
            </div>
          </Card>
        </div>
        <div className="space-y-6 xl:col-span-2">
          <Card title="Last 6 months">
            <Bars data={d.months.map((m) => ({ label: monthName(m.key).split(' ')[0], a: m.received, b: m.payouts + m.expenses }))} />
            <table className="tbl mt-4">
              <thead><tr><th>Month</th><th className="text-right">In</th><th className="text-right">Payouts</th><th className="text-right">Expenses</th></tr></thead>
              <tbody>
                {[...d.months].reverse().map((m) => (
                  <tr key={m.key}><td>{monthName(m.key)}</td><td className="text-right tabular-nums">{inr(m.received)}</td><td className="text-right tabular-nums">{inr(m.payouts)}</td><td className="text-right tabular-nums">{inr(m.expenses)}</td></tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card title={`Waiting for payment (${d.pendingPay.length})`}>
            {d.pendingPay.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {d.pendingPay.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                    <a className="truncate link" href={`/admin/projects/${p.id}`}>{p.name}</a>
                    <Badge>{p.payStatus}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No open project is marked Pending or Partly paid.</Empty>
            )}
          </Card>
          <Card title="Owed to the team (approved, unpaid)">
            <ul className="divide-y divide-slate-100 text-sm">
              {employees.filter((e) => e.unpaid.length).map((e) => (
                <li key={e.id} className="flex justify-between py-2"><span>{e.name}</span><span className="tabular-nums">{inr(e.unpaid.reduce((t, r) => t + r.pay, 0))}</span></li>
              ))}
            </ul>
            {!employees.some((e) => e.unpaid.length) && <Empty>Nothing owed.</Empty>}
          </Card>
        </div>
      </div>
    </div>
  );
}
