'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, Empty, Progress } from '@/components/ui';
import { norm } from '@/lib/util';

export type ProjectRow = {
  id: string;
  name: string;
  pid: string;
  category: string;
  client: string;
  clientId: string;
  status: string;
  start: string;
  deadline: string;
  deadlineText: string;
  startText: string;
  pct: number;
  done: number;
  total: number;
  overdue: number;
  payStatus: string;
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
    <div className="card animate-enter overflow-hidden">
      <div className="grid gap-2.5 border-b border-[#e6effd] bg-[#fcfdff] p-4 sm:grid-cols-[1fr_210px_190px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c96bf]" />
          <input
            className="inp pl-9"
            placeholder="Search project, client or DDS-P ID"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select className="inp" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="inp" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="Open">Open (running, not started, on hold)</option>
          {['Running', 'Not started', 'On hold', 'Completed', 'Cancelled'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead>
            <tr>
              <th>Project</th>
              <th>Category</th>
              <th>Status</th>
              <th className="w-48">Progress</th>
              <th>Start</th>
              <th>Deadline</th>
              <th>Payment</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="max-w-xs">
                  <Link href={`/admin/projects/${r.id}`} className="block truncate font-semibold text-[#0f2557] hover:text-brand-700">
                    {r.name}
                  </Link>
                  <span className="font-mono text-xs text-[#647da8]">{r.pid}</span>
                </td>
                <td className="whitespace-nowrap text-xs font-medium text-[#4b648f]">{r.category}</td>
                <td>
                  <Badge>{r.status}</Badge>
                </td>
                <td>
                  <Progress pct={r.pct} label={`${r.done}/${r.total}`} thin tone={r.overdue ? 'amber' : r.pct === 100 ? 'green' : 'brand'} />
                </td>
                <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{r.startText}</td>
                <td className="whitespace-nowrap font-mono text-xs text-[#54709e]">{r.deadlineText}</td>
                <td>{r.payStatus ? <Badge>{r.payStatus}</Badge> : <span className="text-[#8ba2c7]">–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <Empty>No projects match your current filters.</Empty>}
      </div>
      <div className="border-t border-[#e6effd] bg-[#fafcff] px-4 py-2.5 font-mono text-xs text-[#5c76a3]">
        Showing {shown.length} of {rows.length} projects
      </div>
    </div>
  );
}
