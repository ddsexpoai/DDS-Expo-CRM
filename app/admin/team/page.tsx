import { EmployeeForm, PinForm } from '@/components/team/team-forms';
import { Card, PageTitle } from '@/components/ui';
import { EMPLOYEE_GROUPS } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { dashboard, rowIsBy, unpaidOf } from '@/lib/metrics';
import { inr, monthKey } from '@/lib/util';

export default async function TeamPage() {
  const snap = await getSnapshot();
  const d = dashboard(snap);
  const month = monthKey();
  const groups = Object.entries(EMPLOYEE_GROUPS);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Team"
        sub="Set each person's sign-in PIN, daily work limit and type. Changes save to 5. DDS Employees."
      />
      {groups.map(([gid, label]) => {
        const people = snap.core.employees.filter((e) => e.groupId === gid);
        if (!people.length) return null;
        return (
          <Card key={gid} title={`${label} (${people.length})`} pad={false}>
            <div className="overflow-x-auto">
              <table className="tbl min-w-[980px]">
                <thead>
                  <tr>
                    <th>Person</th>
                    <th className="text-right">Today</th>
                    <th className="text-right">This month</th>
                    <th className="text-right">All time</th>
                    <th className="text-right">Unpaid</th>
                    <th>Sign-in PIN</th>
                    <th>Limit · type · status</th>
                  </tr>
                </thead>
                <tbody>
                  {people.map((e) => {
                    const rows = snap.work.rows.filter((r) => rowIsBy(r, e));
                    const t = d.team.find((x) => x.e.id === e.id);
                    return (
                      <tr key={e.id}>
                        <td>
                          <div className="font-semibold text-[#0f2557]">{e.name}</div>
                          <div className="text-xs text-[#5d77a3]">
                            <span className="font-mono">{e.eid}</span> · {e.payModel || 'pay model not set'}
                          </div>
                        </td>
                        <td className="text-right font-mono tabular-nums">
                          {t?.today ?? 0}
                          {e.dailyLimit ? ` / ${e.dailyLimit}` : ''}
                        </td>
                        <td className="text-right font-mono tabular-nums">
                          {rows.filter((r) => r.workDate.startsWith(month)).length}
                        </td>
                        <td className="text-right font-mono tabular-nums">{rows.length}</td>
                        <td className="text-right font-mono font-medium tabular-nums">
                          {inr(rows.reduce((s, r) => s + unpaidOf(r), 0))}
                        </td>
                        <td>
                          <PinForm id={e.id} hasPin={!!e.pinHash} />
                          {!e.pinHash && <div className="mt-1 text-[11px] font-medium text-amber-700">No PIN yet: can’t sign in</div>}
                        </td>
                        <td>
                          <EmployeeForm id={e.id} limit={e.dailyLimit} type={e.type} status={e.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
