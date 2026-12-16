import Link from 'next/link';
import type { ReactNode } from 'react';
import { initials } from '@/lib/util';

export function Card({ title, action, children, className = '', pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          {action}
        </div>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

const TONES: Record<string, string> = {
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  violet: 'bg-violet-50 text-violet-700',
  orange: 'bg-orange-50 text-orange-700',
};

export function toneOf(label: string): keyof typeof TONES {
  switch (label) {
    case 'Approved': case 'Completed': case 'Live': case 'Paid': case 'Converted': case 'Active':
      return 'green';
    case 'Submitted': case 'Running': case 'Testing': case 'Contacted':
      return 'blue';
    case 'In progress': case 'Partly paid': case 'Interested': case 'Follow-up': case 'Medium':
      return 'amber';
    case 'Rework': case 'Stuck': case 'Pending': case 'High': case 'Unpaid':
      return 'red';
    case 'On hold':
      return 'orange';
    case 'Planning': case 'New':
      return 'violet';
    default:
      return 'slate';
  }
}

export function Badge({ children, tone }: { children: ReactNode; tone?: keyof typeof TONES }) {
  const t = tone || (typeof children === 'string' ? toneOf(children) : 'slate');
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONES[t]}`}>{children}</span>;
}

export function Progress({ pct, label, tone = 'brand', thin = false }: { pct: number; label?: string; tone?: 'brand' | 'green' | 'red' | 'amber'; thin?: boolean }) {
  const bar = { brand: 'bg-brand-500', green: 'bg-emerald-500', red: 'bg-red-500', amber: 'bg-amber-500' }[tone];
  return (
    <div className="flex items-center gap-2">
      <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${thin ? 'h-1.5' : 'h-2.5'}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
      {label && <span className="whitespace-nowrap text-xs tabular-nums text-slate-500">{label}</span>}
    </div>
  );
}

export function Stat({ label, value, sub, href, tone = 'slate' }: { label: string; value: ReactNode; sub?: ReactNode; href?: string; tone?: 'slate' | 'red' | 'green' | 'blue' | 'amber' }) {
  const color = { slate: 'text-slate-900', red: 'text-red-600', green: 'text-emerald-600', blue: 'text-brand-600', amber: 'text-amber-600' }[tone];
  const body = (
    <div className="card h-full p-4 transition hover:border-brand-500/40">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export function People({ names }: { names: string[] }) {
  if (!names.length) return <span className="text-xs text-slate-400">No one yet</span>;
  return (
    <div className="flex -space-x-1.5">
      {names.slice(0, 5).map((n) => (
        <span key={n} title={n} className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand-100 text-[10px] font-semibold text-brand-700">
          {initials(n)}
        </span>
      ))}
      {names.length > 5 && <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[10px] text-slate-600">+{names.length - 5}</span>}
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

export function Bars({ data }: { data: { label: string; a: number; b: number }[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  return (
    <div>
      <div className="flex h-32 items-end gap-3">
        {data.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-28 w-full items-end justify-center gap-1">
              <div className="w-1/3 rounded-t bg-emerald-500" style={{ height: `${(d.a / max) * 100}%` }} title={`In: ₹${d.a.toLocaleString('en-IN')}`} />
              <div className="w-1/3 rounded-t bg-slate-300" style={{ height: `${(d.b / max) * 100}%` }} title={`Out: ₹${d.b.toLocaleString('en-IN')}`} />
            </div>
            <span className="text-[11px] text-slate-500">{d.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-sm bg-emerald-500" /> Money in</span>
        <span className="flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-sm bg-slate-300" /> Payouts + expenses</span>
      </div>
    </div>
  );
}
