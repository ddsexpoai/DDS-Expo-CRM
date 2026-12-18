// Everything with a date that the admin should be reminded about, used by the dashboard and the daily email.
import { indexes, OPEN_PROJECT } from './metrics';
import type { Snapshot } from './types';
import { addDays, daysFrom, todayIST } from './util';

export type Due = {
  kind: 'Deliverable' | 'Project deadline' | 'Reminder' | 'Renewal' | 'Follow-up' | 'AI task' | 'AI module';
  title: string;
  sub: string;
  due: string;
  href: string;
  priority?: string;
};

export function dueItems(s: Snapshot) {
  const today = todayIST();
  const idx = indexes(s);
  const name = (id: string) => idx.employeeById.get(id)?.name || '';
  const all: Due[] = [];
  for (const p of s.projects) {
    if (!OPEN_PROJECT.includes(p.status)) continue;
    if (p.deadline) all.push({ kind: 'Project deadline', title: p.name, sub: `${p.pid} · ${p.category}`, due: p.deadline, href: `/admin/projects/${p.id}` });
    for (const d of p.deliverables)
      if (d.due && !['Approved', 'Cancelled'].includes(d.status) && d.workType !== 'Payment')
        all.push({ kind: 'Deliverable', title: d.name, sub: `${p.name} · ${d.assigneeIds.map(name).join(', ') || 'not assigned'} · ${d.status}`, due: d.due, href: `/admin/projects/${p.id}` });
  }
  for (const p of s.projects)
    if (p.renewal && p.status !== 'Cancelled') all.push({ kind: 'Renewal', title: p.name, sub: p.pid, due: p.renewal, href: `/admin/projects/${p.id}` });
  for (const r of s.extra.reminders)
    if (r.status !== 'Done' && r.due)
      all.push({ kind: 'Reminder', title: r.name, sub: [r.time, r.notes.slice(0, 80)].filter(Boolean).join(' · '), due: r.due, href: '/admin/reminders', priority: r.priority });
  for (const l of s.extra.leads)
    if (l.followUp && !['Converted', 'Not interested', 'Junk / wrong number'].includes(l.status))
      all.push({ kind: 'Follow-up', title: `Call ${l.name}`, sub: `${l.phone || 'no phone'} · ${l.status}`, due: l.followUp, href: '/admin/leads' });
  for (const m of s.extra.ai) {
    if (m.target && !['Live', 'Dropped'].includes(m.stage)) all.push({ kind: 'AI module', title: m.name, sub: `${m.mid} · ${m.stage}`, due: m.target, href: '/admin/ai' });
    for (const t of m.tasks)
      if (t.due && !['Approved'].includes(t.status)) all.push({ kind: 'AI task', title: t.name, sub: `${m.name} · ${t.assigneeIds.map(name).join(', ') || 'not assigned'}`, due: t.due, href: '/admin/ai' });
  }
  all.sort((a, b) => a.due.localeCompare(b.due));

  const renewSoon = addDays(today, 7);
  const isRenewalWindow = (d: Due) => d.kind !== 'Renewal' || (d.due >= addDays(today, -30) && d.due <= renewSoon);
  const overdue = all.filter((d) => d.due < today && isRenewalWindow(d));
  const dueToday = all.filter((d) => d.due === today);
  const tomorrow = all.filter((d) => d.due === addDays(today, 1));
  const thisWeek = all.filter((d) => d.due > addDays(today, 1) && d.due <= addDays(today, 7));

  const waiting = s.work.rows.filter((r) => r.status === 'Submitted');
  const oldest = waiting.reduce((m, r) => Math.max(m, r.workDate ? daysFrom(r.workDate, today) : 0), 0);
  return { today, overdue, dueToday, tomorrow, thisWeek, waiting: waiting.length, oldestWaitingDays: oldest };
}

export const daysLate = (due: string) => daysFrom(due, todayIST());
