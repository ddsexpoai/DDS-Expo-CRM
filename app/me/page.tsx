import { ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import Link from 'next/link';
import { Badge, Card, Empty, PageTitle, Stat } from '@/components/ui';
import { requireMember } from '@/lib/auth';
import { getSnapshot } from '@/lib/data';
import { memberTaskOptions } from '@/lib/member';
import { activeEmployees, isPayout, rowIsBy, unpaidOf } from '@/lib/metrics';
import { fmtDate, inr, monthKey, todayIST } from '@/lib/util';

export default async function MePage({ searchParams }: { searchParams: Promise<{ as?: string; saved?: string }> }) {
  const sp = await searchParams;
  const { employee: me, isAdmin, employees } = await requireMember(sp.as);
  if (!me) {
    return (
      <div className="max-w-2xl">
        <PageTitle title="Work for a person" sub="Choose who you are adding or checking work for" />
        <div className="card animate-enter grid gap-2.5 p-5 sm:grid-cols-2">
          {activeEmployees(employees)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((e) => (
              <Link
                key={e.id}
                href={`/me?as=${e.id}`}
                className="group flex items-center justify-between rounded-lg border border-[#dce8fa] bg-white px-4 py-3 text-sm font-medium text-[#0f2557] transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-700"
              >
                <span>{e.name}</span>
                <ArrowRight className="h-4 w-4 text-[#8aa4cf] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </Link>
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
  const payouts = snap.extra.payments
    .filter((p) => isPayout(p) && p.employeeIds.includes(me.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  const q = isAdmin ? `?as=${me.id}` : '';

  return (
    <div className="space-y-6">
      {sp.saved && (
        <div className="animate-enter flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Saved. The work is in the Work Log and on the project.</span>
        </div>
      )}
      <PageTitle
        title={isAdmin ? `${me.name}'s work` : `Hi ${me.name.split(' ')[0]}`}
        sub={`${fmtDate(today)}${me.type ? ` · ${me.type}` : ''}`}
        action={
          <Link href={`/me/submit${q}`} className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Submit work</span>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-5">
        <div className="animate-enter stagger-1">
          <Stat
            label="Today"
            value={me.dailyLimit ? `${todayN} / ${me.dailyLimit}` : todayN}
            sub={me.dailyLimit ? 'pieces vs daily limit' : 'pieces submitted'}
            tone={me.dailyLimit && todayN >= me.dailyLimit ? 'green' : 'blue'}
          />
        </div>
        <div className="animate-enter stagger-2">
          <Stat
            label="This month"
            value={rows.filter((r) => r.workDate.startsWith(month) && r.status !== 'Cancelled').length}
            sub="pieces"
          />
        </div>
        <div className="animate-enter stagger-3">
          <Stat
            label="Open tasks"
            value={tasks.length}
            sub={`${tasks.filter((t) => t.due && t.due < today).length} overdue`}
            tone={tasks.some((t) => t.due && t.due < today) ? 'red' : 'slate'}
          />
        </div>
        <div className="animate-enter stagger-4">
          <Stat label="To fix" value={rework.length} sub="sent back by admin" tone={rework.length ? 'red' : 'slate'} />
        </div>
        <div className="animate-enter stagger-5">
          <Stat label="Approved, unpaid" value={inr(unpaid)} sub="your pay due" tone="blue" />
        </div>
      </div>

      {rework.length > 0 && (
        <Card title="Sent back: please fix">
          <ul className="divide-y divide-[#edf3fc]">
            {rework.map((r) => (
              <li key={r.id} className="py-3 text-sm first:pt-0 last:pb-0">
                <div className="font-semibold text-[#0f2557]">
                  {r.name} <span className="font-mono text-xs font-normal text-[#647da8]">{r.taskId}</span>
                </div>
                <p className="mt-1 whitespace-pre-line text-red-700">{r.comments || 'No comment given.'}</p>
                {r.deliverableIds[0] && (
                  <Link
                    className="mt-1.5 inline-flex items-center gap-1 text-xs link"
                    href={`/me/submit?task=p:${r.deliverableIds[0]}${isAdmin ? `&as=${me.id}` : ''}`}
                  >
                    <span>Submit the fixed version</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={`My open tasks (${tasks.length})`} pad={false}>
        {tasks.length ? (
          <ul className="divide-y divide-[#edf3fc]">
            {tasks.map((t) => (
              <li
                key={t.ref}
                className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-[#f5f9ff]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0f2557]">{t.label}</div>
                  <div className="mt-0.5 truncate text-xs text-[#5d77a3]">
                    {t.where} · <span className="font-mono">{t.taskId}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <Badge>{t.status}</Badge>
                    <span className={`font-mono text-xs ${t.due && t.due < today ? 'font-semibold text-red-600' : 'text-[#5d77a3]'}`}>
                      {t.due ? `due ${fmtDate(t.due)}` : 'no due date'}
                    </span>
                  </div>
                </div>
                <Link
                  className="btn-ghost shrink-0 px-3 py-1.5 text-xs"
                  href={`/me/submit?task=${t.ref}${isAdmin ? `&as=${me.id}` : ''}`}
                >
                  Submit
                </Link>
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
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Work</th>
                  <th>Status</th>
                  <th className="text-right">Pay</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 60).map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{fmtDate(r.workDate)}</td>
                    <td className="max-w-xs">
                      <div className="truncate font-medium text-[#0f2557]">{r.name}</div>
                      <div className="truncate text-xs text-[#5d77a3]">{r.clientName}</div>
                    </td>
                    <td><Badge>{r.status || '–'}</Badge></td>
                    <td className="whitespace-nowrap text-right font-mono text-xs">
                      {r.pay ? `₹${r.pay} · ${r.payout || 'Unpaid'}` : r.payout === 'No pay (salary)' ? 'salary' : '–'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty>No work yet.</Empty>}
          </div>
        </Card>

        <Card title="My payouts">
          {payouts.length ? (
            <ul className="divide-y divide-[#edf3fc] text-sm">
              {payouts.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <span className="text-[#4b648f]">
                    <span className="font-mono text-xs">{fmtDate(p.date)}</span>
                    {p.period ? ` · ${p.period}` : ''}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#0b1f44]">{inr(p.amount)}</span>
                </li>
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
