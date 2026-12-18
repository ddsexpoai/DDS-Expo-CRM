import Link from 'next/link';
import { AddForm } from '@/components/crm/editor';
import { EmployeeForm, PinForm } from '@/components/team/team-forms';
import { Card, PageTitle } from '@/components/ui';
import { addEmployee } from '@/lib/crud';
import { EMPLOYEE_GROUPS } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { FIELDS } from '@/lib/fields';
import { dashboard, rowIsBy, unpaidOf } from '@/lib/metrics';
import { inr, monthKey } from '@/lib/util';

export default async function EmployeesPage() {
  const snap = await getSnapshot();
  const d = dashboard(snap);
  const month = monthKey();
  return (
    <div className="space-y-6">
      <PageTitle title="5. Employees" sub="Groups as in Monday. Click a name to edit every field; set PINs so people can sign in." />
      <details className="card p-4">
        <summary className="cursor-pointer text-sm font-semibold">+ Add an employee</summary>
        <div className="mt-3">
          <AddForm action={addEmployee} fields={FIELDS.employees} label="Add employee">
            <div>
              <label className="lbl">Team *</label>
              <select className="inp" name="group" required defaultValue="topics">
                {Object.entries(EMPLOYEE_GROUPS).map(([id, t]) => <option key={id} value={id}>{t}</option>)}
              </select>
            </div>
          </AddForm>
        </div>
      </details>
      {Object.entries(EMPLOYEE_GROUPS).map(([gid, label]) => {
        const people = snap.core.employees.filter((e) => e.groupId === gid);
        if (!people.length) return null;
        return (
          <Card key={gid} title={`${label} (${people.length})`} pad={false}>
            <div className="overflow-x-auto">
              <table className="tbl min-w-[1000px]">
                <thead><tr><th>Person</th><th className="text-right">Today</th><th className="text-right">This month</th><th className="text-right">Open tasks</th><th className="text-right">Unpaid</th><th>Sign-in PIN</th><th>Limit · type · status</th></tr></thead>
                <tbody>
                  {people.map((e) => {
                    const rows = snap.work.rows.filter((r) => rowIsBy(r, e));
                    const t = d.team.find((x) => x.e.id === e.id);
                    return (
                      <tr key={e.id}>
                        <td>
                          <Link className="font-semibold text-[#0f2557] hover:text-brand-700" href={`/admin/item/employees/${e.id}`}>{e.name}</Link>
                          <div className="text-xs text-[#5d77a3]"><span className="font-mono">{e.eid || 'no ID'}</span> · {e.payModel || 'pay model not set'}{e.phone ? ` · ${e.phone}` : ''}</div>
                        </td>
                        <td className="text-right font-mono tabular-nums">{t?.today ?? 0}{e.dailyLimit ? ` / ${e.dailyLimit}` : ''}</td>
                        <td className="text-right font-mono tabular-nums">{rows.filter((r) => r.workDate.startsWith(month)).length}</td>
                        <td className="text-right font-mono tabular-nums">{t ? `${t.open}${t.overdue ? ` (${t.overdue} late)` : ''}` : '–'}</td>
                        <td className="text-right font-mono tabular-nums">{inr(rows.reduce((s, r) => s + unpaidOf(r), 0))}</td>
                        <td><PinForm id={e.id} hasPin={!!e.pinHash} />{!e.pinHash && <div className="mt-1 text-[11px] font-medium text-amber-700">No PIN yet: can’t sign in</div>}</td>
                        <td><EmployeeForm id={e.id} limit={e.dailyLimit} type={e.type} status={e.status} /></td>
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
