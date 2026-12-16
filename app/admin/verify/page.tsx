import Link from 'next/link';
import { ReviewForm } from '@/components/verify/review-form';
import { Badge, Card, Empty, PageTitle } from '@/components/ui';
import { ACCOUNT_URL, B } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { indexes, rowIsBy } from '@/lib/metrics';
import { gql, isMock } from '@/lib/monday';
import { fmtDate, minutesBetween } from '@/lib/util';

export const dynamic = 'force-dynamic';

async function filesFor(ids: string[]): Promise<Record<string, { name: string; url: string }[]>> {
  if (!ids.length || isMock()) return {};
  try {
    const d = await gql<any>(`query { items(ids: [${ids.slice(0, 100).join(',')}]) { id assets { name public_url } } }`);
    return Object.fromEntries(d.items.map((it: any) => [String(it.id), (it.assets || []).map((a: any) => ({ name: a.name, url: a.public_url }))]));
  } catch {
    return {};
  }
}

export default async function VerifyPage() {
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const rows = snap.work.rows.filter((r) => r.status === 'Submitted').sort((a, b) => b.workDate.localeCompare(a.workDate) || b.id.localeCompare(a.id));
  const files = await filesFor(rows.filter((r) => r.hasFile).map((r) => r.id));
  const recent = snap.work.rows.filter((r) => ['Approved', 'Rework'].includes(r.status)).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 12);
  return (
    <div className="space-y-6">
      <PageTitle title="Verify work" sub={`${rows.length} submissions waiting. Approve with the pay, or send back with a comment.`} />
      {rows.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.map((r) => {
            const p = r.projectIds.map((x) => idx.projectById.get(x)).find(Boolean);
            const emp = snap.core.employees.find((e) => rowIsBy(r, e));
            const mins = minutesBetween(r.start, r.end);
            const extra = [
              r.token !== null && `Token ${r.token}`,
              r.duration !== null && `${r.duration} sec`,
              r.posted && `${r.posted}${r.postedOn ? ' on ' + r.postedOn : ''}`,
              r.revisions !== null && `${r.revisions} revisions`,
            ].filter(Boolean);
            return (
              <div key={r.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="text-xs text-slate-500">
                      {emp?.name || r.empName || 'Unknown'} · {fmtDate(r.workDate)} {r.start && `· ${r.start}–${r.end}`}{mins !== null ? ` (${Math.floor(mins / 60)}h ${mins % 60}m)` : ''}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">
                      {p ? <Link className="link" href={`/admin/projects/${p.id}`}>{p.name}</Link> : r.clientName || 'No project'} {r.taskId && `· ${r.taskId}`}
                    </div>
                  </div>
                  <Badge>{r.workType || 'Work'}</Badge>
                </div>
                {r.changes && <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-2 text-sm text-slate-700">{r.changes}</p>}
                {extra.length > 0 && <p className="mt-2 text-xs text-slate-600">{extra.join(' · ')}</p>}
                <div className="mt-2 flex flex-wrap gap-3 text-sm">
                  {r.link && <a className="link" href={r.link} target="_blank" rel="noreferrer">Open link</a>}
                  {(files[r.id] || []).map((f) => <a key={f.url} className="link" href={f.url} target="_blank" rel="noreferrer">{f.name}</a>)}
                  {r.hasFile && !files[r.id]?.length && (
                    <a className="link" href={`${ACCOUNT_URL}/boards/${B.worklog}/pulses/${r.id}`} target="_blank" rel="noreferrer">File in Monday</a>
                  )}
                  {!r.link && !r.hasFile && <span className="text-xs text-slate-400">No file or link</span>}
                </div>
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <ReviewForm rowId={r.id} salary={/salary/i.test(emp?.payModel || '')} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card><Empty>Nothing to verify right now.</Empty></Card>
      )}
      <Card title="Recently reviewed" pad={false}>
        <table className="tbl">
          <thead><tr><th>Work</th><th>By</th><th>Date</th><th>Result</th><th>Pay</th></tr></thead>
          <tbody>
            {recent.map((r) => (
              <tr key={r.id}>
                <td className="max-w-xs truncate">{r.name}</td>
                <td>{r.empName}</td>
                <td className="whitespace-nowrap">{fmtDate(r.workDate)}</td>
                <td><Badge>{r.status}</Badge></td>
                <td className="tabular-nums">{r.pay ? `₹${r.pay}` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
