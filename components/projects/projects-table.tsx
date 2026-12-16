'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, Progress } from '@/components/ui';
import { norm } from '@/lib/util';

export type ProjectRow = {
  id: string; name: string; pid: string; category: string; client: string; clientId: string; status: string; start: string;
  deadline: string; deadlineText: string; startText: string; pct: number; done: number; total: number; overdue: number; payStatus: string;
};

export function ProjectsTable({ rows, categories, initialStatus }: { rows: ProjectRow[]; categories: string[]; initialStatus: string }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState(initialStatus);
  const shown = useMemo(() => {
    const k = norm(q);
    return rows.filter(
      (r) =>
        (!cat || r.category === cat) &&
        (!status || (status === 'Open' ? ['Running', 'Not started', 'On hold'].includes(r.status) : r.status === status)) &&
        (!k || norm(`${r.name} ${r.pid} ${r.client}`).includes(k)),
    );
  }, [rows, q, cat, status]);
  return (
    <div className="card">
      <div className="grid gap-2 border-b border-slate-100 p-3 sm:grid-cols-[1fr_200px_160px]">
        <input className="inp" placeholder="Search project, client or DDS-P ID" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="inp" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="inp" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="Open">Open (running, not started, on hold)</option>
          {['Running', 'Not started', 'On hold', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr><th>Project</th><th>Category</th><th>Status</th><th className="w-48">Progress</th><th>Start</th><th>Deadline</th><th>Payment</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="max-w-xs">
                  <Link href={`/admin/projects/${r.id}`} className="block truncate font-medium hover:text-brand-700">{r.name}</Link>
                  <span className="text-xs text-slate-500">{r.pid}</span>
                </td>
                <td className="whitespace-nowrap text-slate-600">{r.category}</td>
                <td><Badge>{r.status}</Badge></td>
                <td><Progress pct={r.pct} label={`${r.done}/${r.total}`} thin tone={r.overdue ? 'amber' : r.pct === 100 ? 'green' : 'brand'} /></td>
                <td className="whitespace-nowrap text-slate-600">{r.startText}</td>
                <td className="whitespace-nowrap text-slate-600">{r.deadlineText}</td>
                <td>{r.payStatus ? <Badge>{r.payStatus}</Badge> : <span className="text-slate-400">–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="py-8 text-center text-sm text-slate-500">No projects match.</p>}
      </div>
      <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-500">{shown.length} of {rows.length} projects</p>
    </div>
  );
}
