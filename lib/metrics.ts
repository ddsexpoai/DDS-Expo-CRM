import { PAYMENT_GROUPS } from './config';
import type { AiModule, Client, Deliverable, Employee, Payment, Project, Snapshot, WorkRow } from './types';
import { addDays, monthKey, monthsBack, pct, similarName, todayIST, weekStart } from './util';

export const OPEN_PROJECT = ['Running', 'Not started'];
const CLOSED_TASK = ['Approved', 'Cancelled'];

export function progressOf(p: Project) {
  const ds = p.deliverables.filter((d) => d.workType !== 'Payment' && d.status !== 'Cancelled');
  const done = ds.filter((d) => d.status === 'Approved').length;
  const submitted = ds.filter((d) => d.status === 'Submitted').length;
  const today = todayIST();
  const overdue = ds.filter((d) => d.due && d.due < today && !CLOSED_TASK.includes(d.status)).length;
  return { done, total: ds.length, pct: pct(done, ds.length), submitted, overdue };
}

export function aiProgress(m: AiModule) {
  const ts = m.tasks;
  const done = ts.filter((x) => x.status === 'Approved').length;
  const amount = ts.reduce((s, x) => s + (x.amount || 0), 0);
  const paid = ts.filter((x) => x.payment === 'Paid').reduce((s, x) => s + (x.amount || 0), 0);
  return { done, total: ts.length, pct: pct(done, ts.length), amount, paid };
}

export function indexes(s: Snapshot) {
  const projectById = new Map(s.projects.map((p) => [p.id, p]));
  const clientById = new Map(s.core.clients.map((c) => [c.id, c]));
  const employeeById = new Map(s.core.employees.map((e) => [e.id, e]));
  const deliverableById = new Map<string, Deliverable>();
  for (const p of s.projects) for (const d of p.deliverables) deliverableById.set(d.id, d);
  const projectsByClient = new Map<string, Project[]>();
  for (const p of s.projects)
    for (const c of p.clientIds) projectsByClient.set(c, [...(projectsByClient.get(c) || []), p]);
  // also trust the client's own Projects column
  for (const c of s.core.clients)
    for (const pid of c.projectIds) {
      const p = projectById.get(pid);
      if (p && !(projectsByClient.get(c.id) || []).includes(p)) projectsByClient.set(c.id, [...(projectsByClient.get(c.id) || []), p]);
    }
  return { projectById, clientById, employeeById, deliverableById, projectsByClient };
}
export type Idx = ReturnType<typeof indexes>;

export function clientOf(p: Project, idx: Idx): Client | undefined {
  for (const id of p.clientIds) {
    const c = idx.clientById.get(id);
    if (c) return c;
  }
  for (const [cid, ps] of idx.projectsByClient) if (ps.includes(p)) return idx.clientById.get(cid);
  return undefined;
}

export function activeEmployees(emps: Employee[]) {
  return emps.filter((e) => e.status !== 'Inactive' && e.groupId !== 'group_mm9z3qc5');
}

/** Does this work row belong to the employee (linked, or by the name chosen in the form)? */
export function rowIsBy(r: WorkRow, e: Employee) {
  if (r.employeeIds.length) return r.employeeIds.includes(e.id);
  return !!r.empName && similarName(r.empName, e.name);
}

export const isPayout = (p: Payment) => p.groupId === PAYMENT_GROUPS.payouts || p.type === 'Employee payout';
export const isExpense = (p: Payment) =>
  p.groupId === PAYMENT_GROUPS.expenses || ['Ad spend', 'Hosting / domain', 'Software / tools', 'Other expense'].includes(p.type);
export const isReceived = (p: Payment) => !isPayout(p) && !isExpense(p) && p.type !== 'Refund';

export function unpaidOf(r: WorkRow) {
  return r.status === 'Approved' && r.payout !== 'Paid' && r.payout !== 'No pay (salary)' && (r.pay || 0) > 0 ? r.pay || 0 : 0;
}

export function openTasksFor(e: Employee, s: Snapshot, idx: Idx) {
  const out: { kind: 'project' | 'ai'; id: string; name: string; taskId: string; due: string; status: string; workType: string; where: string; whereId: string }[] = [];
  for (const p of s.projects) {
    if (!OPEN_PROJECT.includes(p.status) && p.status !== 'On hold') continue;
    for (const d of p.deliverables)
      if (d.assigneeIds.includes(e.id) && !CLOSED_TASK.includes(d.status))
        out.push({ kind: 'project', id: d.id, name: d.name, taskId: d.taskId, due: d.due, status: d.status, workType: d.workType, where: p.name, whereId: p.id });
  }
  for (const m of s.extra.ai)
    for (const x of m.tasks)
      if (x.assigneeIds.includes(e.id) && !CLOSED_TASK.includes(x.status))
        out.push({ kind: 'ai', id: x.id, name: x.name, taskId: x.taskId, due: x.due, status: x.status, workType: 'Other', where: m.name, whereId: m.id });
  return out.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
}

export function dashboard(s: Snapshot) {
  const idx = indexes(s);
  const today = todayIST();
  const month = monthKey(today);
  const running = s.projects.filter((p) => p.status === 'Running');
  const notStarted = s.projects.filter((p) => p.status === 'Not started');
  const open = [...running, ...notStarted];

  const overdue: { d: Deliverable; p: Project }[] = [];
  for (const p of open)
    for (const d of p.deliverables)
      if (d.due && d.due < today && !CLOSED_TASK.includes(d.status) && d.workType !== 'Payment') overdue.push({ d, p });
  overdue.sort((a, b) => a.d.due.localeCompare(b.d.due));

  const rowsThisMonth = s.work.rows.filter((r) => r.workDate.startsWith(month) && r.status !== 'Cancelled');
  const toVerify = s.work.rows.filter((r) => r.status === 'Submitted');
  const unpaidTotal = s.work.rows.reduce((t, r) => t + unpaidOf(r), 0);

  // clients active this month: a project open, work done for them, or a payment received
  const active = new Map<string, { client: Client; open: number; work: number; paid: number }>();
  const touch = (cid: string) => {
    const c = idx.clientById.get(cid);
    if (!c) return null;
    if (!active.has(cid)) active.set(cid, { client: c, open: 0, work: 0, paid: 0 });
    return active.get(cid)!;
  };
  for (const p of open) {
    const c = clientOf(p, idx);
    if (c) touch(c.id)!.open++;
  }
  for (const r of rowsThisMonth)
    for (const pid of r.projectIds) {
      const p = idx.projectById.get(pid);
      const c = p && clientOf(p, idx);
      if (c) touch(c.id)!.work++;
    }
  const pays = s.extra.payments;
  for (const p of pays.filter((x) => x.date.startsWith(month) && isReceived(x)))
    for (const cid of p.clientIds) {
      const a = touch(cid);
      if (a) a.paid += p.amount;
    }
  const activeClients = [...active.values()].sort((a, b) => b.work - a.work || b.open - a.open);

  // team
  const team = activeEmployees(s.core.employees).map((e) => {
    const rows = s.work.rows.filter((r) => rowIsBy(r, e));
    const tasks = openTasksFor(e, s, idx);
    return {
      e,
      today: rows.filter((r) => r.workDate === today && r.status !== 'Cancelled').length,
      month: rows.filter((r) => r.workDate.startsWith(month) && r.status !== 'Cancelled').length,
      toVerify: rows.filter((r) => r.status === 'Submitted').length,
      rework: rows.filter((r) => r.status === 'Rework').length,
      open: tasks.length,
      overdue: tasks.filter((x) => x.due && x.due < today).length,
      unpaid: rows.reduce((t, r) => t + unpaidOf(r), 0),
    };
  });

  // money
  const months = monthsBack(6).map((k) => {
    const inMonth = pays.filter((p) => p.date.startsWith(k));
    return {
      key: k,
      received: inMonth.filter(isReceived).reduce((t, p) => t + p.amount, 0),
      payouts: inMonth.filter(isPayout).reduce((t, p) => t + p.amount, 0),
      expenses: inMonth.filter(isExpense).reduce((t, p) => t + p.amount, 0),
    };
  });
  const thisMonth = months[months.length - 1];
  const pendingPay = open.filter((p) => p.payStatus === 'Pending' || p.payStatus === 'Partly paid');

  // leads
  const ws = weekStart(today);
  const leadsWeek = s.extra.leads.filter((l) => l.date >= ws);
  const leadStatus: Record<string, number> = {};
  for (const l of s.extra.leads) leadStatus[l.status] = (leadStatus[l.status] || 0) + 1;
  const followUps = s.extra.leads.filter(
    (l) => l.followUp && l.followUp <= today && !['Converted', 'Not interested', 'Junk / wrong number'].includes(l.status),
  );

  const in30 = addDays(today, 30);
  const renewals = s.projects
    .filter((p) => p.renewal && p.renewal <= in30 && p.renewal >= addDays(today, -30) && p.status !== 'Cancelled')
    .sort((a, b) => a.renewal.localeCompare(b.renewal));

  return {
    idx, today, month, running, notStarted, open, overdue, rowsThisMonth, toVerify, unpaidTotal, activeClients, team,
    months, thisMonth, pendingPay, leadsWeek, leadStatus, followUps, renewals,
  };
}
