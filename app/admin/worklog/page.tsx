import Link from 'next/link';
import { BulkForm } from '@/components/crm/bulk';
import { Badge, Card, Empty, PageTitle } from '@/components/ui';
import { getSnapshot } from '@/lib/data';
import { indexes } from '@/lib/metrics';
import { fmtDate, monthKey, norm } from '@/lib/util';

const OPS = [
  { value: 'status:Approved', label: 'Set status: Approved' },
  { value: 'status:Rework', label: 'Set status: Rework' },
  { value: 'status:Cancelled', label: 'Set status: Cancelled' },
  { value: 'payout:Paid', label: 'Set payout: Paid' },
  { value: 'payout:Unpaid', label: 'Set payout: Unpaid' },
  { value: 'payout:No pay (salary)', label: 'Set payout: No pay (salary)' },
];

export default async function WorkLogPage({ searchParams }: { searchParams: Promise<{ month?: string; status?: string; person?: string; q?: string }> }) {
  const sp = await searchParams;
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const month = sp.month ?? monthKey();
  const q = norm(sp.q || '');
  const rows = snap.work.rows
    .filter((r) => (!month || r.workDate.startsWith(month)) && (!sp.status || r.status === sp.status) && (!sp.person || r.groupId === sp.person))
    .filter((r) => !q || norm(`${r.name} ${r.clientName} ${r.taskId} ${r.empName}`).includes(q))
    .sort((a, b) => b.workDate.localeCompare(a.workDate) || b.id.localeCompare(a.id));
  const groups = snap.work.groups.filter((g) => rows.some((r) => r.groupId === g.id));
  return (
    <div className="space-y-6">
      <PageTitle title="4. Work Log" sub="Every work entry, grouped by person as in Monday. Tick rows to change many at once; click a row to edit it and see its files." />
      <form className="card grid gap-2 p-3 sm:grid-cols-[150px_160px_200px_1fr_auto]" method="get">
        <input className="inp" type="month" name="month" defaultValue={month} aria-label="Month" />
        <select className="inp" name="status" defaultValue={sp.status || ''} aria-label="Status">
          <option value="">All statuses</option>
          {['Submitted', 'In progress', 'Approved', 'Rework', 'Cancelled', 'Not started'].map((x) => <option key={x}>{x}</option>)}
        </select>
        <select className="inp" name="person" defaultValue={sp.person || ''} aria-label="Person">
          <option value="">Everyone</option>
          {snap.work.groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
        </select>
        <input className="inp" name="q" defaultValue={sp.q || ''} placeholder="Search work, client or Task ID" />
        <div className="flex gap-2"><button className="btn-primary">Show</button><Link className="btn-ghost" href="/admin/worklog?month=">All months</Link></div>
      </form>
      <p className="text-sm text-[#5d77a3]">{rows.length} entries</p>
      {groups.map((g) => {
        const list = rows.filter((r) => r.groupId === g.id).slice(0, 300);
        return (
          <Card key={g.id} title={`${g.title} (${list.length})`} pad={false}>
            <BulkForm board="worklog" ops={OPS}>
              <div className="overflow-x-auto">
                <table className="tbl min-w-[900px]">
                  <thead><tr><th className="w-8" /><th>Date</th><th>Work</th><th>Project / client</th><th>Type</th><th>Status</th><th>Price</th><th>Payout</th></tr></thead>
                  <tbody>
                    {list.map((r) => {
                      const p = r.projectIds.map((x) => idx.projectById.get(x)).find(Boolean);
                      return (
                        <tr key={r.id} className="hover:bg-[#f7faff]">
                          <td><input type="checkbox" name="ids" value={r.id} aria-label={`Select ${r.name}`} /></td>
                          <td className="whitespace-nowrap">{fmtDate(r.workDate)}{r.start && <div className="text-[11px] text-[#5d77a3]">{r.start}–{r.end}</div>}</td>
                          <td className="max-w-[240px]"><Link className="block truncate font-medium hover:text-brand-700" href={`/admin/item/worklog/${r.id}`}>{r.name}</Link><span className="text-[11px] text-[#5d77a3]">{r.taskId}{r.hasFile ? ' · file' : ''}{r.link ? ' · link' : ''}</span></td>
                          <td className="max-w-[220px] truncate text-[#4b648f]">{p ? <Link className="hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link> : r.clientName || '–'}</td>
                          <td className="whitespace-nowrap text-[#4b648f]">{r.workType || '–'}</td>
                          <td><Badge>{r.status || '–'}</Badge></td>
                          <td className="tabular-nums">{r.pay ? `₹${r.pay}` : '–'}</td>
                          <td className="whitespace-nowrap text-xs">{r.payout || '–'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </BulkForm>
          </Card>
        );
      })}
      {!rows.length && <Card><Empty>No work entries match. Try “All months”.</Empty></Card>}
    </div>
  );
}
