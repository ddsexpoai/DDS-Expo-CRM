import Link from 'next/link';
import { BulkForm } from '@/components/crm/bulk';
import { AddForm } from '@/components/crm/editor';
import { Badge, Card, Empty, PageTitle } from '@/components/ui';
import { L } from '@/lib/config';
import { addLead } from '@/lib/crud';
import { getSnapshot } from '@/lib/data';
import { FIELDS } from '@/lib/fields';
import { fmtDate, todayIST } from '@/lib/util';

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const snap = await getSnapshot();
  const today = todayIST();
  const leads = snap.extra.leads.filter((l) => !sp.status || l.status === sp.status).sort((a, b) => b.date.localeCompare(a.date));
  const ops = L.leadStatus.map((x) => ({ value: `status:${x}`, label: `Set status: ${x}` }));
  return (
    <div className="space-y-6">
      <PageTitle title="6. Ad Leads" sub="Leads from client ad campaigns, grouped by client as in Monday" />
      <details className="card p-4">
        <summary className="cursor-pointer text-sm font-semibold">+ Add a lead</summary>
        <div className="mt-3">
          <AddForm action={addLead} fields={FIELDS.leads.filter((f) => !['handledBy', 'status'].includes(f.key))} values={{ date: today }} label="Add lead">
            <div>
              <label className="lbl">Client (whose ad it came from)</label>
              <select className="inp" name="clientId" defaultValue="">
                <option value="">Not set</option>
                {snap.core.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </AddForm>
        </div>
      </details>
      <form method="get" className="flex flex-wrap gap-1.5">
        {['', ...L.leadStatus].map((x) => (
          <button key={x} name="status" value={x} className={`rounded-full border px-2.5 py-1 text-xs ${((sp.status || '') === x) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-[#dce8fa] text-[#4b648f]'}`}>
            {x || 'All'} <span className="text-[#8aa2c8]">{x ? snap.extra.leads.filter((l) => l.status === x).length : snap.extra.leads.length}</span>
          </button>
        ))}
      </form>
      {snap.extra.leadGroups.map((g) => {
        const list = leads.filter((l) => l.groupId === g.id);
        if (!list.length) return null;
        return (
          <Card key={g.id} title={`${g.title} (${list.length})`} pad={false}>
            <BulkForm board="leads" ops={ops}>
              <div className="overflow-x-auto">
                <table className="tbl min-w-[860px]">
                  <thead><tr><th className="w-8" /><th>Lead</th><th>Phone</th><th>City</th><th>Source</th><th>Date</th><th>Status</th><th>Next follow-up</th></tr></thead>
                  <tbody>
                    {list.map((l) => (
                      <tr key={l.id}>
                        <td><input type="checkbox" name="ids" value={l.id} aria-label={`Select ${l.name}`} /></td>
                        <td className="max-w-[220px]"><Link className="block truncate font-medium hover:text-brand-700" href={`/admin/item/leads/${l.id}`}>{l.name}</Link>{l.requirement && <span className="block truncate text-[11px] text-[#5d77a3]">{l.requirement}</span>}</td>
                        <td className="whitespace-nowrap">{l.phone ? <a className="link" href={`tel:${l.phone}`}>{l.phone}</a> : '–'}</td>
                        <td className="text-[#4b648f]">{l.city || '–'}</td>
                        <td className="text-[#4b648f]">{l.source || '–'}</td>
                        <td className="whitespace-nowrap">{fmtDate(l.date)}</td>
                        <td><Badge>{l.status}</Badge></td>
                        <td className={`whitespace-nowrap ${l.followUp && l.followUp <= today ? 'font-medium text-red-600' : ''}`}>{l.followUp ? fmtDate(l.followUp) : '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </BulkForm>
          </Card>
        );
      })}
      {!leads.length && <Card><Empty>No leads match.</Empty></Card>}
    </div>
  );
}
