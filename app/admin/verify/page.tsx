import { ExternalLink, FileText } from 'lucide-react';
import Link from 'next/link';
import { ReviewForm } from '@/components/verify/review-form';
import { Badge, Card, Empty, PageTitle } from '@/components/ui';
import { ACCOUNT_URL, B } from '@/lib/config';
import { getSnapshot } from '@/lib/data';
import { indexes, rowIsBy } from '@/lib/metrics';
import { gql, isMock } from '@/lib/monday';
import { fmtDate, minutesBetween } from '@/lib/util';

export const dynamic = 'force-dynamic';

const VIDEO = ['mp4', 'webm', 'mov', 'm4v'];
const PREVIEW = ['jpg', 'jpeg', 'png', 'gif', 'webp', ...VIDEO];

async function filesFor(ids: string[]): Promise<Record<string, { name: string; url: string; ext: string }[]>> {
  if (!ids.length || isMock()) return {};
  try {
    const d = await gql<any>(`query { items(ids: [${ids.slice(0, 100).join(',')}]) { id assets { name public_url file_extension } } }`);
    return Object.fromEntries(d.items.map((it: any) => [String(it.id), (it.assets || []).map((a: any) => ({ name: a.name, url: a.public_url, ext: String(a.file_extension || '').replace('.', '').toLowerCase() }))]));
  } catch {
    return {};
  }
}

export default async function VerifyPage() {
  const snap = await getSnapshot();
  const idx = indexes(snap);
  const rows = snap.work.rows
    .filter((r) => r.status === 'Submitted')
    .sort((a, b) => b.workDate.localeCompare(a.workDate) || b.id.localeCompare(a.id));
  const files = await filesFor(rows.filter((r) => r.hasFile).map((r) => r.id));
  const recent = snap.work.rows
    .filter((r) => ['Approved', 'Rework'].includes(r.status))
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, 12);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Verify work"
        sub={`${rows.length} submissions waiting. Approve with the pay, or send back with a comment.`}
      />
      {rows.length ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.map((r, i) => {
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
              <article
                key={r.id}
                className="card animate-enter p-5 transition-all duration-200 hover:border-brand-300"
                style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-[15px] font-semibold text-[#0b1f44]">{r.name}</h3>
                    <div className="mt-1 text-xs text-[#54709e]">
                      <span className="font-medium text-[#152647]">{emp?.name || r.empName || 'Unknown'}</span> · {fmtDate(r.workDate)}
                      {r.start && ` · ${r.start}–${r.end}`}
                      {mins !== null ? ` (${Math.floor(mins / 60)}h ${mins % 60}m)` : ''}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[#5d77a3]">
                      {p ? (
                        <Link className="link" href={`/admin/projects/${p.id}`}>
                          {p.name}
                        </Link>
                      ) : (
                        r.clientName || 'No project'
                      )}{' '}
                      {r.taskId && <span className="font-mono">· {r.taskId}</span>}
                    </div>
                  </div>
                  <Badge>{r.workType || 'Work'}</Badge>
                </div>

                {r.changes && (
                  <p className="mt-3 whitespace-pre-line rounded-lg border border-[#e6effd] bg-[#f7faff] px-3.5 py-2.5 text-sm text-[#1e3a6d]">
                    {r.changes}
                  </p>
                )}

                {extra.length > 0 && <p className="mt-2.5 font-mono text-xs text-[#54709e]">{extra.join(' · ')}</p>}

                {(files[r.id] || []).some((f) => PREVIEW.includes(f.ext)) && (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(files[r.id] || []).filter((f) => PREVIEW.includes(f.ext)).map((f) => (
                      <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-[#dce8fa] bg-[#f7faff] hover:border-brand-400">
                        {VIDEO.includes(f.ext) ? (
                          <video src={f.url} controls preload="metadata" className="max-h-72 w-full bg-black" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={f.url} alt={f.name} className="max-h-72 w-full object-contain" />
                        )}
                        <span className="block truncate px-2.5 py-1.5 text-[11px] text-[#4b648f]">{f.name}</span>
                      </a>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                  {r.link && (
                    <a className="inline-flex items-center gap-1 link" href={r.link} target="_blank" rel="noreferrer">
                      <span>Open link</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {(files[r.id] || []).filter((f) => !PREVIEW.includes(f.ext)).map((f) => (
                    <a key={f.url} className="inline-flex items-center gap-1 link" href={f.url} target="_blank" rel="noreferrer">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{f.name}</span>
                    </a>
                  ))}
                  <a className="ml-auto text-xs link" href={`/admin/item/worklog/${r.id}`}>Edit entry</a>
                  {r.hasFile && !files[r.id]?.length && (
                    <a
                      className="inline-flex items-center gap-1 link"
                      href={`${ACCOUNT_URL}/boards/${B.worklog}/pulses/${r.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>File in Monday</span>
                    </a>
                  )}
                  {!r.link && !r.hasFile && <span className="text-xs text-[#8aa2c8]">No file or link attached</span>}
                </div>

                <div className="mt-4 border-t border-[#e8f0fc] pt-4">
                  <ReviewForm rowId={r.id} salary={/salary/i.test(emp?.payModel || '')} />
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Card><Empty>Nothing to verify right now.</Empty></Card>
      )}

      <Card title="Recently reviewed" pad={false}>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Work</th>
                <th>By</th>
                <th>Date</th>
                <th>Result</th>
                <th className="text-right">Pay</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td className="max-w-xs truncate font-medium text-[#0f2557]">{r.name}</td>
                  <td className="text-[#4b648f]">{r.empName}</td>
                  <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{fmtDate(r.workDate)}</td>
                  <td><Badge>{r.status}</Badge></td>
                  <td className="text-right font-mono tabular-nums font-medium">{r.pay ? `₹${r.pay}` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
