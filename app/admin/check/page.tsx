import Link from 'next/link';
import { BulkForm } from '@/components/crm/bulk';
import { FillDatesForm, ReviewManyForm } from '@/components/crm/check-forms';
import { Badge, Card, Empty, PageTitle } from '@/components/ui';
import { getSnapshot } from '@/lib/data';
import { activeEmployees, clientOf, indexes, OPEN_PROJECT } from '@/lib/metrics';
import { daysFrom, fmtDate, phoneKey, similarName, todayIST } from '@/lib/util';

function Section({ n, title, help, children }: { n: number; title: string; help: string; children: React.ReactNode }) {
  return (
    <Card title={<span>{title} <span className="ml-1 rounded-md bg-brand-100 px-1.5 py-0.5 font-mono text-xs text-brand-700">{n}</span></span>} pad={false}>
      <p className="border-b border-[#edf3fc] px-4 py-2 text-xs text-[#5d77a3]">{help}</p>
      {n ? children : <Empty>All good here.</Empty>}
    </Card>
  );
}

export default async function DataCheckPage() {
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const today = todayIST();
  const open = snap.projects.filter((p) => OPEN_PROJECT.includes(p.status));
  const pastDeadline = open.filter((p) => p.status === 'Running' && p.deadline && p.deadline < today).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const noDeliverables = open.filter((p) => !p.deliverables.length);
  const noDates = open.filter((p) => !p.start || !p.deadline);
  const live = (d: { status: string; workType: string }) => !['Approved', 'Cancelled'].includes(d.status) && d.workType !== 'Payment';
  const missingDue = open.map((p) => ({ p, n: p.deliverables.filter((d) => live(d) && !d.due).length, fillable: p.start ? p.deliverables.filter((d) => live(d) && !d.due && d.dayNo !== null).length : 0 })).filter((x) => x.n);
  const unassigned = open.map((p) => ({ p, n: p.deliverables.filter((d) => live(d) && !d.assigneeIds.length).length })).filter((x) => x.n);
  const oldWaiting = snap.work.rows.filter((r) => r.status === 'Submitted' && r.workDate && daysFrom(r.workDate, today) > 7).sort((a, b) => a.workDate.localeCompare(b.workDate));
  const team = activeEmployees(snap.core.employees);
  const teamGaps = team.filter((e) => !e.pinHash || !e.type || !e.dailyLimit || !e.payModel);
  const noPhone = snap.core.clients.filter((c) => !c.phone && c.groupId !== 'group_mm9zf6ax');
  const dupes: [string, string, string][] = [];
  const byPhone = new Map<string, typeof snap.core.clients>();
  for (const c of snap.core.clients) {
    const k = phoneKey(c.phone);
    if (k.length >= 10) byPhone.set(k, [...(byPhone.get(k) || []), c]);
  }
  for (const list of byPhone.values()) if (list.length > 1) dupes.push([list[0].id, list[1].id, `same phone ${list[0].phone}`]);
  const cs = snap.core.clients;
  for (let i = 0; i < cs.length && dupes.length < 40; i++)
    for (let j = i + 1; j < cs.length; j++)
      if (similarName(cs[i].name, cs[j].name) && !dupes.some((d) => d.includes(cs[i].id) && d.includes(cs[j].id))) dupes.push([cs[i].id, cs[j].id, 'similar names']);
  const unpaidDone = snap.projects.filter((p) => p.status === 'Completed' && ['Pending', 'Partly paid'].includes(p.payStatus));
  const cname = (id: string) => idx.clientById.get(id)?.name || id;
  const total = pastDeadline.length + noDeliverables.length + noDates.length + missingDue.length + unassigned.length + oldWaiting.length + teamGaps.length + dupes.length + unpaidDone.length;

  return (
    <div className="space-y-6">
      <PageTitle title="Data check" sub={`${total} things in the CRM look wrong or unfinished. Fix them here or on each page; every change saves to Monday.`} />

      <Section n={pastDeadline.length} title="Running projects past their deadline" help="Mark finished ones Completed, or open the project to move the deadline.">
        <BulkForm board="projects" ops={[{ value: 'status:Completed', label: 'Set status: Completed' }, { value: 'status:On hold', label: 'Set status: On hold' }, { value: 'status:Cancelled', label: 'Set status: Cancelled' }]}>
          <table className="tbl">
            <thead><tr><th className="w-8" /><th>Project</th><th>Client</th><th>Deadline</th></tr></thead>
            <tbody>
              {pastDeadline.map((p) => (
                <tr key={p.id}>
                  <td><input type="checkbox" name="ids" value={p.id} aria-label={`Select ${p.name}`} /></td>
                  <td><Link className="font-medium hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link> <span className="font-mono text-xs text-[#5d77a3]">{p.pid}</span></td>
                  <td className="text-[#4b648f]">{clientOf(p, idx)?.name || '–'}</td>
                  <td className="whitespace-nowrap font-mono text-xs text-red-600">{fmtDate(p.deadline)} · {daysFrom(p.deadline, today)}d late</td>
                </tr>
              ))}
            </tbody>
          </table>
        </BulkForm>
      </Section>

      <Section n={oldWaiting.length} title="Work waiting for approval for more than a week" help="Most are older entries copied from DDS Staff. Approve the ones that were accepted (with a price if it applies), cancel the rest. Open the Verify page to check files one by one.">
        <ReviewManyForm>
          <div className="max-h-[32rem] overflow-y-auto">
            <table className="tbl">
              <thead><tr><th className="w-8" /><th>Date</th><th>Work</th><th>By</th><th>Price</th></tr></thead>
              <tbody>
                {oldWaiting.map((r) => (
                  <tr key={r.id}>
                    <td><input type="checkbox" name="ids" value={r.id} aria-label={`Select ${r.name}`} /></td>
                    <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{fmtDate(r.workDate)}</td>
                    <td className="max-w-[320px]"><Link className="block truncate hover:text-brand-700" href={`/admin/item/worklog/${r.id}`}>{r.name}</Link><span className="text-[11px] text-[#5d77a3]">{r.clientName}</span></td>
                    <td className="text-[#4b648f]">{r.empName}</td>
                    <td className="font-mono text-xs">{r.pay ? `₹${r.pay}` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ReviewManyForm>
      </Section>

      <Section n={missingDue.length} title="Open projects with deliverables that have no due date" help="Due dates drive reminders and the overdue list. Fill them from the project start date where the deliverable has a Day no.; set the rest on the project page.">
        <div className="space-y-3 p-4">
          <FillDatesForm ids={missingDue.filter((x) => x.fillable).map((x) => x.p.id)} count={missingDue.reduce((t, x) => t + x.fillable, 0)} />
          <ul className="divide-y divide-[#edf3fc] text-sm">
            {missingDue.map(({ p, n }) => (
              <li key={p.id} className="flex justify-between py-2"><Link className="hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link><span className="font-mono text-xs text-[#5d77a3]">{n} without a date{!p.start ? ' · project has no start date' : ''}</span></li>
            ))}
          </ul>
        </div>
      </Section>

      <Section n={unassigned.length} title="Open projects with deliverables nobody is assigned to" help="Assign people on the project page so the work shows in their task list.">
        <ul className="divide-y divide-[#edf3fc] px-4 text-sm">
          {unassigned.map(({ p, n }) => (
            <li key={p.id} className="flex justify-between py-2"><Link className="hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link><span className="font-mono text-xs text-[#5d77a3]">{n} unassigned</span></li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Section n={noDates.length} title="Open projects missing a start date or deadline" help="Open each project and set the dates.">
          <ul className="divide-y divide-[#edf3fc] px-4 text-sm">
            {noDates.map((p) => (
              <li key={p.id} className="flex justify-between py-2"><Link className="hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link><span className="text-xs text-[#5d77a3]">{!p.start ? 'no start' : ''}{!p.start && !p.deadline ? ' · ' : ''}{!p.deadline ? 'no deadline' : ''}</span></li>
            ))}
          </ul>
        </Section>
        <Section n={noDeliverables.length} title="Open projects with no deliverables" help="Add deliverables on the project page, or mark the project Completed.">
          <ul className="divide-y divide-[#edf3fc] px-4 text-sm">
            {noDeliverables.map((p) => (
              <li key={p.id} className="flex justify-between py-2"><Link className="hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link><Badge>{p.status}</Badge></li>
            ))}
          </ul>
        </Section>
        <Section n={teamGaps.length} title="Team members with missing details" help="Without a PIN they cannot sign in; without a daily limit the dashboard can't show their load.">
          <ul className="divide-y divide-[#edf3fc] px-4 text-sm">
            {teamGaps.map((e) => (
              <li key={e.id} className="flex justify-between gap-2 py-2">
                <Link className="hover:text-brand-700" href={`/admin/item/employees/${e.id}`}>{e.name}</Link>
                <span className="text-right text-xs text-[#5d77a3]">{[!e.pinHash && 'no PIN', !e.type && 'no type', !e.dailyLimit && 'no daily limit', !e.payModel && 'no pay model'].filter(Boolean).join(' · ')}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section n={unpaidDone.length} title="Completed projects still waiting for payment" help="Record the payment on Accounts, or correct the payment status.">
          <ul className="divide-y divide-[#edf3fc] px-4 text-sm">
            {unpaidDone.map((p) => (
              <li key={p.id} className="flex justify-between py-2"><Link className="hover:text-brand-700" href={`/admin/projects/${p.id}`}>{p.name}</Link><Badge>{p.payStatus}</Badge></li>
            ))}
          </ul>
        </Section>
      </div>

      <Section n={dupes.length} title="Clients that may be duplicates" help="Same phone number or very similar names. Open both; archive the extra one after moving its projects.">
        <ul className="divide-y divide-[#edf3fc] px-4 text-sm">
          {dupes.map(([a, b, why]) => (
            <li key={`${a}-${b}`} className="flex flex-wrap justify-between gap-2 py-2">
              <span><Link className="link" href={`/admin/clients/${a}`}>{cname(a)}</Link> and <Link className="link" href={`/admin/clients/${b}`}>{cname(b)}</Link></span>
              <span className="text-xs text-[#5d77a3]">{why}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Card title={`Clients without a phone number (${noPhone.length})`}>
        <p className="mb-2 text-xs text-[#5d77a3]">The phone number is what finds a returning client. Add it on each client's page.</p>
        <div className="flex flex-wrap gap-1.5">
          {noPhone.slice(0, 80).map((c) => <Link key={c.id} href={`/admin/clients/${c.id}`} className="rounded-md border border-[#dce8fa] px-2 py-0.5 text-xs text-[#35507c] hover:border-brand-300 hover:text-brand-700">{c.name}</Link>)}
          {noPhone.length > 80 && <span className="text-xs text-[#5d77a3]">+{noPhone.length - 80} more</span>}
        </div>
      </Card>
    </div>
  );
}
