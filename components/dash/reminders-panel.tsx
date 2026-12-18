import { AlarmClock, Bell, CalendarClock, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { Card } from '@/components/ui';
import { type Due } from '@/lib/reminders';
import { daysFrom, fmtDate } from '@/lib/util';

const KIND_TONE: Record<Due['kind'], string> = {
  Deliverable: 'bg-brand-50 text-brand-700',
  'Project deadline': 'bg-violet-50 text-violet-700',
  Reminder: 'bg-amber-50 text-amber-800',
  Renewal: 'bg-teal-50 text-teal-700',
  'Follow-up': 'bg-pink-50 text-pink-700',
  'AI task': 'bg-slate-100 text-slate-700',
  'AI module': 'bg-slate-100 text-slate-700',
};

function List({ items, today, empty, late = false }: { items: Due[]; today: string; empty: string; late?: boolean }) {
  if (!items.length) return <p className="py-3 text-sm text-[#7b91b6]">{empty}</p>;
  return (
    <ul className="divide-y divide-[#edf3fc]">
      {items.slice(0, 8).map((d, i) => (
        <li key={`${d.href}-${d.title}-${i}`} className="py-2">
          <Link href={d.href} className="group block">
            <div className="flex items-center justify-between gap-2">
              <span className={`rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${KIND_TONE[d.kind]}`}>{d.kind}</span>
              <span className={`font-mono text-[11px] ${late ? 'font-semibold text-red-600' : 'text-[#5d77a3]'}`}>
                {late ? `${daysFrom(d.due, today)}d late` : fmtDate(d.due)}
              </span>
            </div>
            <div className="mt-0.5 truncate text-sm font-medium text-[#0f2557] group-hover:text-brand-700">{d.title}</div>
            <div className="truncate text-xs text-[#5d77a3]">{d.sub}</div>
          </Link>
        </li>
      ))}
      {items.length > 8 && (
        <li className="pt-2 text-xs"><Link className="link" href="/admin/reminders">+{items.length - 8} more</Link></li>
      )}
    </ul>
  );
}

export function RemindersPanel({ r }: { r: { today: string; overdue: Due[]; dueToday: Due[]; tomorrow: Due[]; thisWeek: Due[]; waiting: number; oldestWaitingDays: number } }) {
  const cols = [
    { title: 'Overdue', icon: AlarmClock, items: r.overdue, empty: 'Nothing overdue.', late: true, tone: 'text-red-600' },
    { title: 'Due today', icon: Bell, items: r.dueToday, empty: 'Nothing due today.', tone: 'text-amber-600' },
    { title: 'Tomorrow', icon: CalendarClock, items: r.tomorrow, empty: 'Nothing due tomorrow.', tone: 'text-brand-600' },
    { title: 'Later this week', icon: CalendarDays, items: r.thisWeek, empty: 'Nothing else this week.', tone: 'text-[#4b648f]' },
  ];
  return (
    <Card
      title="Reminders and deadlines"
      action={
        <div className="flex items-center gap-3 text-xs">
          {r.waiting > 0 && <Link className="link" href="/admin/verify">{r.waiting} waiting for approval{r.oldestWaitingDays > 2 ? ` (oldest ${r.oldestWaitingDays}d)` : ''}</Link>}
          <Link className="link" href="/admin/reminders">+ Add reminder</Link>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {cols.map((c) => (
          <div key={c.title}>
            <div className={`mb-1 flex items-center gap-1.5 text-sm font-semibold ${c.tone}`}>
              <c.icon className="h-4 w-4" /> {c.title} <span className="font-mono text-xs text-[#7b91b6]">{c.items.length}</span>
            </div>
            <List items={c.items} today={r.today} empty={c.empty} late={c.late} />
          </div>
        ))}
      </div>
    </Card>
  );
}
