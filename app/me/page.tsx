import Link from 'next/link';
import { Badge, Card, Empty, PageTitle, Stat } from '@/components/ui';
import { requireMember } from '@/lib/auth';
import { getSnapshot } from '@/lib/data';
import { activeEmployees, isPayout, rowIsBy, unpaidOf } from '@/lib/metrics';
import { memberTaskOptions } from '@/lib/member';
import { fmtDate, inr, monthKey, todayIST } from '@/lib/util';

export default async function MePage({ searchParams }: { searchParams: Promise<{ as?: string; saved?: string }> }) {
  const sp = await searchParams;
  const { employee: me, isAdmin, employees } = await requireMember(sp.as);
  if (!me) {
    return (
      <div className="max-w-2xl">
        <PageTitle title="Work for a person" sub="Choose who you are adding or checking work for" />
        <div className="card grid gap-2 p-4 sm:grid-cols-2">
          {activeEmployees(employees).sort((a, b) => a.name.localeCompare(b.name)).map((e) => (
            <Link key={e.id} href={`/me?as=${e.id}`} className="rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50">{e.name}</Link>
          ))}
        </div>
      </div>
    );
  }
  const snap = await getSnapshot();
  const today = todayIST();
  const month = monthKey(today);
  const rows = snap.work.rows.filter((r) => rowIsBy(r, me)).sort((a, b) => b.workDate.localeCompare(a.workDate) || b.id.localeCompare(a.id));
  const tasks = memberTaskOptions(me, snap);
  const rework = rows.filter((r) => r.status === 'Rework');
  const todayN = rows.filter((r) => r.workDate === today && r.status !== 'Cancelled').length;
  const unpaid = rows.reduce((t, r) => t + unpaidOf(r), 0);
  const payouts = snap.extra.payments.filter((p) => isPayout(p) && p.employeeIds.includes(me.id)).sort((a, b) => b.date.localeCompare(a.date));
  const q = isAdmin ? `?as=${me.id}` : '';
  return (
    <div className="space-y-6">
      {sp.saved && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Saved. The work is in the Work Log and on the project.</p>}
      <PageTitle title={isAdmin ? `${me.name}'s work` : `Hi ${me.name.split(' ')[0]}`} sub={`${fmtDate(today)} · ${me.type || ''}`} action={<Link href={`/me/submit${q}`} className="btn-primary">+ Submit work</Link>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Today" value={me.dailyLimit ? `${todayN} / ${me.dailyLimit}` : todayN} sub={me.dailyLimit ? 'pieces vs daily limit' : 'pieces submitted'} tone={me.dailyLimit && todayN >= me.dailyLimit ? 'green' : 'slate'} />
        <Stat label="This month" value={rows.filter((r) => r.workDate.startsWith(month) && r.status !== 'Cancelled').length} sub="pieces" />
        <Stat label="Open tasks" value={tasks.length} sub={`${tasks.filter((t) => t.due && t.due < today).length} overdue`} tone={tasks.some((t) => t.due && t.due < today) ? 'red' : 'slate'} />
        <Stat label="To fix" value={rework.length} sub="sent back by admin" tone={rework.length ? 'red' : 'slate'} />
        <Stat label="Approved, unpaid" value={inr(unpaid)} sub="your pay due" tone="blue" />
      </div>

      {rework.length > 0 && (
        <Card title="Sent back: please fix">
          <ul className="divide-y divide-slate-100">
            {rework.map((r) => (
              <li key={r.id} className="py-2 text-sm">
                <div className="font-medium">{r.name} <span className="text-xs font-normal text-slate-500">{r.taskId}</span></div>
                <p className="whitespace-pre-line text-red-700">{r.comments || 'No comment given.'}</p>
                {r.deliverableIds[0] && <Link className="text-xs link" href={`/me/submit?task=p:${r.deliverableIds[0]}${isAdmin ? `&as=${me.id}` : ''}`}>Submit the fixed version</Link>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={`My open tasks (${tasks.length})`} pad={false}>
        {tasks.length ? (
          <ul className="divide-y divide-slate-100">
            {tasks.map((t) => (
              <li key={t.ref} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{t.label}</div>
                  <div className="truncate text-xs text-slate-500">{t.where} · {t.taskId}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge>{t.status}</Badge>
                    <span className={`text-xs ${t.due && t.due < today ? 'font-medium text-red-600' : 'text-slate-500'}`}>{t.due ? `due ${fmtDate(t.due)}` : 'no due date'}</span>
                  </div>
                </div>
                <Link className="btn-ghost shrink-0 px-2.5 py-1 text-xs" href={`/me/submit?task=${t.ref}${isAdmin ? `&as=${me.id}` : ''}`}>Submit</Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No tasks assigned to you right now.</Empty>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="My recent work" pad={false} className="lg:col-span-2">
          <div className="max-h-[28rem] overflow-y-auto">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Work</th><th>Status</th><th>Pay</th></tr></thead>
              <tbody>
                {rows.slice(0, 60).map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{fmtDate(r.workDate)}</td>
                    <td className="max-w-xs"><div className="truncate">{r.name}</div><div className="truncate text-xs text-slate-500">{r.clientName}</div></td>
                    <td><Badge>{r.status || '–'}</Badge></td>
                    <td className="whitespace-nowrap text-xs">{r.pay ? `₹${r.pay} · ${r.payout || 'Unpaid'}` : r.payout === 'No pay (salary)' ? 'salary' : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty>No work yet.</Empty>}
          </div>
        </Card>
        <Card title="My payouts">
          {payouts.length ? (
            <ul className="divide-y divide-slate-100 text-sm">
              {payouts.map((p) => (
                <li key={p.id} className="flex justify-between py-2"><span>{fmtDate(p.date)}{p.period ? ` · ${p.period}` : ''}</span><span className="font-medium">{inr(p.amount)}</span></li>
              ))}
            </ul>
          ) : (
            <Empty>No payouts recorded yet.</Empty>
          )}
        </Card>
      </div>
    </div>
  );
}
