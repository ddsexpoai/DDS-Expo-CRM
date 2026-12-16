import { ArrowUpRight, Inbox } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { initials } from '@/lib/util';

export function Card({
  title,
  action,
  children,
  className = '',
  pad = true,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <section className={`card animate-enter overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-[#eaf1fc] bg-[#fcfdff] px-5 py-3.5">
          <h2 className="font-display text-[15px] font-semibold tracking-tight text-[#0f2557]">{title}</h2>
          {action}
        </div>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

const TONES: Record<string, string> = {
  slate: 'border-[#dde6f5] bg-[#f4f7fc] text-[#455c82]',
  blue: 'border-brand-200 bg-brand-50 text-brand-700',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  red: 'border-red-200 bg-red-50 text-red-700',
  violet: 'border-sky-200 bg-sky-50 text-sky-800',
  orange: 'border-amber-200 bg-amber-50/80 text-amber-800',
};

export function toneOf(label: string): keyof typeof TONES {
  switch (label) {
    case 'Approved':
    case 'Completed':
    case 'Live':
    case 'Paid':
    case 'Converted':
    case 'Active':
      return 'green';
    case 'Submitted':
    case 'Running':
    case 'Testing':
    case 'Contacted':
      return 'blue';
    case 'In progress':
    case 'Partly paid':
    case 'Interested':
    case 'Follow-up':
    case 'Medium':
      return 'amber';
    case 'Rework':
    case 'Stuck':
    case 'Pending':
    case 'High':
    case 'Unpaid':
      return 'red';
    case 'On hold':
      return 'orange';
    case 'Planning':
    case 'New':
      return 'violet';
    default:
      return 'slate';
  }
}

export function Badge({ children, tone }: { children: ReactNode; tone?: keyof typeof TONES }) {
  const t = tone || (typeof children === 'string' ? toneOf(children) : 'slate');
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11.5px] font-medium ${TONES[t]}`}
    >
      {children}
    </span>
  );
}

export function Progress({
  pct,
  label,
  tone = 'brand',
  thin = false,
}: {
  pct: number;
  label?: string;
  tone?: 'brand' | 'green' | 'red' | 'amber';
  thin?: boolean;
}) {
  const bar = {
    brand: 'bg-brand-600',
    green: 'bg-emerald-600',
    red: 'bg-red-600',
    amber: 'bg-amber-500',
  }[tone];
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`w-full overflow-hidden rounded-full bg-[#e6effd] ${thin ? 'h-1.5' : 'h-2'}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`animate-bar-x h-full rounded-full transition-all duration-300 ${bar}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {label && <span className="whitespace-nowrap font-mono text-xs tabular-nums text-[#54709e]">{label}</span>}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  href,
  tone = 'slate',
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  href?: string;
  tone?: 'slate' | 'red' | 'green' | 'blue' | 'amber';
}) {
  const color = {
    slate: 'text-[#0b1f44]',
    red: 'text-red-600',
    green: 'text-emerald-700',
    blue: 'text-brand-700',
    amber: 'text-amber-700',
  }[tone];

  const accentBar = {
    slate: 'bg-brand-500',
    red: 'bg-red-500',
    green: 'bg-emerald-500',
    blue: 'bg-brand-600',
    amber: 'bg-amber-500',
  }[tone];

  const body = (
    <div className="group relative h-full overflow-hidden rounded-xl border border-[#dce8fa] bg-white p-4 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_10px_28px_rgba(29,78,216,0.08)]">
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 transition-transform duration-200 ease-out group-hover:scale-x-100 ${accentBar}`}
      />
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-medium text-[#526d9b]">{label}</div>
        {href && (
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#8aa4cf] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600" />
        )}
      </div>
      <div className={`mt-2 font-display text-2xl font-bold tracking-tight tabular-nums ${color}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-[#647da8]">{sub}</div>}
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export function People({ names }: { names: string[] }) {
  if (!names.length) return <span className="text-xs text-[#8ba2c7]">Unassigned</span>;
  return (
    <div className="flex -space-x-1.5">
      {names.slice(0, 5).map((n) => (
        <span
          key={n}
          title={n}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-brand-200 bg-brand-50 font-display text-[10.5px] font-semibold text-brand-700 ring-2 ring-white transition-transform duration-150 hover:z-10 hover:-translate-y-0.5"
        >
          {initials(n)}
        </span>
      ))}
      {names.length > 5 && (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#dce8fa] bg-[#f4f8ff] font-mono text-[10px] font-semibold text-[#455c82] ring-2 ring-white">
          +{names.length - 5}
        </span>
      )}
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <header className="animate-enter mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e2ecfa] pb-5">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0b1f44] text-balance sm:text-[26px]">
          {title}
        </h1>
        {sub && <p className="mt-1 text-sm text-[#54709e]">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-[#dce8fa] bg-[#f4f8ff] text-[#6d89b8]">
        <Inbox className="h-4.5 w-4.5" />
      </div>
      <p className="max-w-xs text-sm text-[#5c76a3]">{children}</p>
    </div>
  );
}

export function Bars({ data }: { data: { label: string; a: number; b: number }[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  return (
    <div>
      <div className="relative flex h-36 items-end gap-2.5 border-b border-[#e4eefb] pb-2 pt-4">
        {/* Subtle horizontal reference guides */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-[#ecf2fc]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-2/3 border-t border-dashed border-[#ecf2fc]" />
        {data.map((d, idx) => {
          const pctA = Math.max(d.a > 0 ? 6 : 2, (d.a / max) * 100);
          const pctB = Math.max(d.b > 0 ? 6 : 2, (d.b / max) * 100);
          return (
            <div key={d.label} className="group relative flex flex-1 flex-col items-center gap-1.5">
              {/* Hover tooltip */}
              <div className="pointer-events-none absolute -top-10 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#0b1f44] px-2.5 py-1 text-[10.5px] font-mono text-white opacity-0 shadow-md transition-all duration-150 group-hover:-translate-y-0.5 group-hover:opacity-100">
                In ₹{d.a.toLocaleString('en-IN')} · Out ₹{d.b.toLocaleString('en-IN')}
              </div>
              <div className="flex h-28 w-full items-end justify-center gap-1">
                <div
                  className="animate-bar-y w-[38%] rounded-t-sm bg-brand-600 transition-colors duration-150 group-hover:bg-brand-500"
                  style={{ height: `${pctA}%`, animationDelay: `${idx * 45}ms` }}
                  title={`In: ₹${d.a.toLocaleString('en-IN')}`}
                />
                <div
                  className="animate-bar-y w-[38%] rounded-t-sm bg-[#bdd4f8] transition-colors duration-150 group-hover:bg-[#93b9f5]"
                  style={{ height: `${pctB}%`, animationDelay: `${idx * 45 + 30}ms` }}
                  title={`Out: ₹${d.b.toLocaleString('en-IN')}`}
                />
              </div>
              <span className="font-mono text-[11px] font-medium text-[#5c76a3]">{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#54709e]">
        <span className="flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-xs bg-brand-600" />
          Money in
        </span>
        <span className="flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-xs bg-[#bdd4f8]" />
          Payouts + expenses
        </span>
      </div>
    </div>
  );
}
