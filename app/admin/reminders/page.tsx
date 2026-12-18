import Link from 'next/link';
import { QuickSet } from '@/components/crm/bulk';
import { AddForm } from '@/components/crm/editor';
import { Badge, Card, Empty, PageTitle } from '@/components/ui';
import { addReminder } from '@/lib/crud';
import { getSnapshot } from '@/lib/data';
import { FIELDS } from '@/lib/fields';
import { relOptions } from '@/lib/records';
import { dueItems, type Due } from '@/lib/reminders';
import { daysFrom, fmtDate, todayIST } from '@/lib/util';

function DueTable({ items, today }: { items: Due[]; today: string }) {
  if (!items.length) return <Empty>Nothing here.</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="tbl">
        <thead><tr><th>When</th><th>What</th><th>Kind</th><th>Details</th></tr></thead>
        <tbody>
          {items.map((d, i) => (
            <tr key={`${d.href}-${i}`}>
              <td className={`whitespace-nowrap font-mono text-xs ${d.due < today ? 'font-semibold text-red-600' : 'text-[#54709e]'}`}>
                {fmtDate(d.due)}{d.due < today ? ` · ${daysFrom(d.due, today)}d late` : ''}
              </td>
              <td className="max-w-[280px]"><Link className="block truncate font-medium text-[#0f2557] hover:text-brand-700" href={d.href}>{d.title}</Link></td>
              <td><Badge tone="slate">{d.kind}</Badge></td>
              <td className="max-w-[320px] truncate text-xs text-[#5d77a3]">{d.sub}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function RemindersPage() {
  const snap = await getSnapshot();
  const today = todayIST();
  const r = dueItems(snap);
  const mine = [...snap.extra.reminders].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const open = mine.filter((x) => x.status !== 'Done');
  const done = mine.filter((x) => x.status === 'Done');
  return (
    <div className="space-y-6">
      <PageTitle
        title="Reminders"
        sub="Your own reminders plus every dated item in the CRM: deliverables, project deadlines, renewals, lead follow-ups and AI work. The same list is emailed to you each morning."
      />
      <Card title="Add a reminder">
        <AddForm action={addReminder} fields={FIELDS.reminders.filter((f) => f.key !== 'status')} options={relOptions(snap)} values={{ due: today, priority: 'Medium' }} label="Add reminder" />
      </Card>
      <Card title={`Your reminders (${open.length} open)`} pad={false}>
        {open.length ? (
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Due</th><th>Reminder</th><th>Priority</th><th>Linked to</th><th /></tr></thead>
              <tbody>
                {open.map((x) => {
                  const p = snap.projects.find((y) => x.projectIds.includes(y.id));
                  const c = snap.core.clients.find((y) => x.clientIds.includes(y.id));
                  return (
                    <tr key={x.id}>
                      <td className={`whitespace-nowrap font-mono text-xs ${x.due && x.due < today ? 'font-semibold text-red-600' : 'text-[#54709e]'}`}>{fmtDate(x.due)}{x.time ? ` ${x.time}` : ''}</td>
                      <td className="max-w-[320px]"><Link className="block truncate font-medium text-[#0f2557] hover:text-brand-700" href={`/admin/item/reminders/${x.id}`}>{x.name}</Link>{x.notes && <span className="block truncate text-xs text-[#5d77a3]">{x.notes}</span>}</td>
                      <td>{x.priority ? <Badge>{x.priority}</Badge> : '–'}</td>
                      <td className="max-w-[240px] truncate text-xs">
                        {p && <Link className="link" href={`/admin/projects/${p.id}`}>{p.name}</Link>}
                        {!p && c && <Link className="link" href={`/admin/clients/${c.id}`}>{c.name}</Link>}
                        {!p && !c && '–'}
                      </td>
                      <td className="whitespace-nowrap text-right"><QuickSet board="reminders" id={x.id} field="status" value="Done" label="Mark done" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No open reminders. Add one above.</Empty>
        )}
        {done.length > 0 && <p className="border-t border-[#edf3fc] px-4 py-2 text-xs text-[#5d77a3]">{done.length} done reminders are kept in 9. DDS Reminders in Monday.</p>}
      </Card>
      <Card title={`Overdue (${r.overdue.length})`} pad={false}><DueTable items={r.overdue} today={today} /></Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={`Due today (${r.dueToday.length})`} pad={false}><DueTable items={r.dueToday} today={today} /></Card>
        <Card title={`Tomorrow (${r.tomorrow.length})`} pad={false}><DueTable items={r.tomorrow} today={today} /></Card>
      </div>
      <Card title={`Later this week (${r.thisWeek.length})`} pad={false}><DueTable items={r.thisWeek} today={today} /></Card>
    </div>
  );
}
