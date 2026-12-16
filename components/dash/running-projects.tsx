'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, People, Progress } from '@/components/ui';

export type RunningRow = {
  id: string; name: string; pid: string; category: string; client: string; status: string; deadline: string; deadlineText: string;
  late: boolean; pct: number; done: number; total: number; submitted: number; overdue: number; team: string[];
};

export function RunningProjects({ rows, categories }: { rows: RunningRow[]; categories: string[] }) {
  const [cat, setCat] = useState('All');
  const shown = useMemo(() => (cat === 'All' ? rows : rows.filter((r) => r.category === cat)), [cat, rows]);
  const counts = useMemo(() => Object.fromEntries(categories.map((c) => [c, rows.filter((r) => r.category === c).length])), [rows, categories]);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {['All', ...categories.filter((c) => counts[c])].map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-2.5 py-1 text-xs ${cat === c ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {c} <span className="text-slate-400">{c === 'All' ? rows.length : counts[c]}</span>
          </button>
        ))}
      </div>
      <ul className="divide-y divide-slate-100">
        {shown.map((r) => (
          <li key={r.id} className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_auto] sm:items-center sm:gap-4">
            <div className="min-w-0">
              <Link href={`/admin/projects/${r.id}`} className="block truncate text-sm font-medium text-slate-900 hover:text-brand-700">{r.name}</Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span>{r.pid}</span>·<span>{r.category}</span>
                {r.status !== 'Running' && <Badge>{r.status}</Badge>}
              </div>
            </div>
            <div>
              <Progress pct={r.pct} label={`${r.done}/${r.total}`} tone={r.overdue ? 'amber' : r.pct === 100 ? 'green' : 'brand'} />
              <div className="mt-1 flex gap-3 text-xs text-slate-500">
                {r.submitted > 0 && <span className="text-blue-700">{r.submitted} to verify</span>}
                {r.overdue > 0 && <span className="text-red-600">{r.overdue} overdue</span>}
                <span className={r.late ? 'text-red-600' : ''}>Deadline {r.deadlineText}</span>
              </div>
            </div>
            <People names={r.team} />
          </li>
        ))}
        {!shown.length && <li className="py-6 text-center text-sm text-slate-500">No running projects here.</li>}
      </ul>
    </div>
  );
}
