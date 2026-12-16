'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, People, Progress } from '@/components/ui';

export type RunningRow = {
  id: string;
  name: string;
  pid: string;
  category: string;
  client: string;
  status: string;
  deadline: string;
  deadlineText: string;
  late: boolean;
  pct: number;
  done: number;
  total: number;
  submitted: number;
  overdue: number;
  team: string[];
};

export function RunningProjects({ rows, categories }: { rows: RunningRow[]; categories: string[] }) {
  const [cat, setCat] = useState('All');
  const shown = useMemo(() => (cat === 'All' ? rows : rows.filter((r) => r.category === cat)), [cat, rows]);
  const counts = useMemo(
    () => Object.fromEntries(categories.map((c) => [c, rows.filter((r) => r.category === c).length])),
    [rows, categories],
  );

  return (
    <div>
      {/* Interactive category filter controls */}
      <div className="mb-4 flex flex-wrap gap-1.5 rounded-lg border border-[#e6effd] bg-[#f7faff] p-1">
        {['All', ...categories.filter((c) => counts[c])].map((c) => {
          const active = cat === c;
          const n = c === 'All' ? rows.length : counts[c];
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 ${
                active
                  ? 'bg-brand-600 text-white shadow-[0_1px_4px_rgba(29,78,216,0.25)]'
                  : 'text-[#48628e] hover:bg-white hover:text-[#0b1f44]'
              }`}
            >
              <span>{c}</span>
              <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-blue-100' : 'text-[#849cc4]'}`}>
                {n}
              </span>
            </button>
          );
        })}
      </div>

      <ul key={cat} className="animate-fade divide-y divide-[#edf3fc]">
        {shown.map((r) => (
          <li
            key={r.id}
            className="group -mx-2 grid grid-cols-1 gap-2.5 rounded-lg px-2 py-3.5 transition-colors duration-150 hover:bg-[#f5f9ff] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_auto] sm:items-center sm:gap-4"
          >
            <div className="min-w-0">
              <Link
                href={`/admin/projects/${r.id}`}
                className="block truncate text-sm font-semibold text-[#0f2557] transition-colors group-hover:text-brand-700"
              >
                {r.name}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#5d77a3]">
                <span className="font-mono">{r.pid}</span>
                <span aria-hidden="true">·</span>
                <span>{r.category}</span>
                {r.status !== 'Running' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <Badge>{r.status}</Badge>
                  </>
                )}
              </div>
            </div>
            <div>
              <Progress
                pct={r.pct}
                label={`${r.done}/${r.total}`}
                tone={r.overdue ? 'amber' : r.pct === 100 ? 'green' : 'brand'}
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#5d77a3]">
                {r.submitted > 0 && <span className="font-medium text-brand-700">{r.submitted} to verify</span>}
                {r.overdue > 0 && <span className="font-medium text-red-600">{r.overdue} overdue</span>}
                <span className={r.late ? 'font-medium text-red-600' : ''}>Deadline {r.deadlineText}</span>
              </div>
            </div>
            <People names={r.team} />
          </li>
        ))}
        {!shown.length && <li className="py-8 text-center text-sm text-[#5d77a3]">No running projects here.</li>}
      </ul>
    </div>
  );
}
