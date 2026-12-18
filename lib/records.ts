import 'server-only';
import { AI_GROUPS, CATEGORIES, CLIENT_GROUPS, EMPLOYEE_GROUPS, PAYMENT_GROUPS } from './config';
import type { BoardKey, FieldValues } from './fields';
import type { Snapshot } from './types';

type Rec = { title: string; values: FieldValues; groups?: { id: string; title: string }[]; group?: string; back: string; files?: boolean; parentLabel?: string };
const n = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));

/** One item's current values, in the shape the editor expects. */
export function getRecord(board: BoardKey, id: string, s: Snapshot): Rec | null {
  switch (board) {
    case 'clients': {
      const c = s.core.clients.find((x) => x.id === id);
      if (!c) return null;
      return {
        title: c.name, back: `/admin/clients/${c.id}`, group: c.groupId,
        groups: [{ id: CLIENT_GROUPS.active, title: 'Active clients' }, { id: CLIENT_GROUPS.prospects, title: 'Prospects / leads (not sold yet)' }, { id: CLIENT_GROUPS.past, title: 'Past clients' }],
        values: { name: c.name, contact: c.contact, phone: c.phone, email: c.email, businessType: c.businessType, city: c.city, status: c.status, priority: c.priority, since: c.since, notes: c.notes },
      };
    }
    case 'projects': {
      const p = s.projects.find((x) => x.id === id);
      if (!p) return null;
      return {
        title: p.name, back: `/admin/projects/${p.id}`,
        values: { name: p.name, client: p.clientIds, status: p.status, payStatus: p.payStatus, start: p.start, deadline: p.deadline, renewal: p.renewal, liveLink: p.liveLink, vault: p.vault, projectType: p.projectType, scope: p.scope },
      };
    }
    case 'deliverables': {
      for (const p of s.projects) {
        const d = p.deliverables.find((x) => x.id === id);
        if (d) return { title: d.name, back: `/admin/projects/${p.id}`, parentLabel: `${p.name} · ${d.taskId}`, values: { name: d.name, workType: d.workType, assignee: d.assigneeIds, due: d.due, status: d.status, posted: d.posted, notes: d.notes } };
      }
      return null;
    }
    case 'worklog': {
      const r = s.work.rows.find((x) => x.id === id);
      if (!r) return null;
      return {
        title: r.name, back: '/admin/worklog', groups: s.work.groups, group: r.groupId, files: true, parentLabel: `${r.empName} · ${r.clientName}`,
        values: { name: r.name, status: r.status, pay: n(r.pay), payout: r.payout, workType: r.workType, workDate: r.workDate, start: r.start, end: r.end, link: r.link, taskId: r.taskId, clientName: r.clientName, token: n(r.token), duration: n(r.duration), revisions: n(r.revisions), posted: r.posted, changes: r.changes, comments: r.comments },
      };
    }
    case 'employees': {
      const e = s.core.employees.find((x) => x.id === id);
      if (!e) return null;
      return {
        title: e.name, back: '/admin/employees', group: e.groupId, groups: Object.entries(EMPLOYEE_GROUPS).map(([gid, t]) => ({ id: gid, title: t })), parentLabel: e.eid,
        values: { name: e.name, phone: e.phone, email: e.email, type: e.type, status: e.status, payModel: e.payModel, dailyLimit: n(e.dailyLimit), rate: e.rate },
      };
    }
    case 'leads': {
      const l = s.extra.leads.find((x) => x.id === id);
      if (!l) return null;
      return {
        title: l.name, back: '/admin/leads', group: l.groupId, groups: s.extra.leadGroups,
        values: { name: l.name, phone: l.phone, email: l.email, city: l.city, source: l.source, date: l.date, status: l.status, followUp: l.followUp, handledBy: l.handledBy, requirement: l.requirement, notes: l.notes },
      };
    }
    case 'payments': {
      const p = s.extra.payments.find((x) => x.id === id);
      if (!p) return null;
      return {
        title: `${p.pid} · ${p.name}`, back: '/admin/accounts', group: p.groupId,
        groups: [{ id: PAYMENT_GROUPS.received, title: 'Client payments received' }, { id: PAYMENT_GROUPS.payouts, title: 'Employee payouts' }, { id: PAYMENT_GROUPS.expenses, title: 'Expenses' }],
        values: { name: p.name, date: p.date, amount: n(p.amount), type: p.type, mode: p.mode, ref: p.ref, period: p.period, notes: p.notes },
      };
    }
    case 'products': {
      const p = s.core.products.find((x) => x.id === id);
      if (!p) return null;
      return { title: p.name, back: '/admin/catalog', values: { name: p.name, price: p.price, billing: p.billing, status: p.status } };
    }
    case 'catalogItems': {
      for (const p of s.core.products) {
        const d = p.deliverables.find((x) => x.id === id);
        if (d) return { title: d.name, back: '/admin/catalog', parentLabel: p.name, values: { name: d.name, code: d.code, day: String(d.day), workType: d.workType } };
      }
      return null;
    }
    case 'ai': {
      const m = s.extra.ai.find((x) => x.id === id);
      if (!m) return null;
      return {
        title: m.name, back: '/admin/ai', group: m.groupId, groups: AI_GROUPS.map((g) => ({ id: g.group, title: g.name })), parentLabel: m.mid,
        values: { name: m.name, stage: m.stage, priority: m.priority, lead: m.leadIds, team: m.teamIds, start: m.start, target: m.target, amount: n(m.amount), tools: m.tools, link: m.link, contribution: m.contribution, notes: m.notes },
      };
    }
    case 'aiTasks': {
      for (const m of s.extra.ai) {
        const t = m.tasks.find((x) => x.id === id);
        if (t) return { title: t.name, back: '/admin/ai', parentLabel: `${m.name} · ${t.taskId}`, values: { name: t.name, assignee: t.assigneeIds, status: t.status, due: t.due, amount: n(t.amount), payment: t.payment, notes: t.notes } };
      }
      return null;
    }
    case 'reminders': {
      const r = s.extra.reminders.find((x) => x.id === id);
      if (!r) return null;
      return { title: r.name, back: '/admin/reminders', values: { name: r.name, due: r.due, time: r.time, priority: r.priority, status: r.status, project: r.projectIds, client: r.clientIds, notes: r.notes } };
    }
  }
  return null;
}

export const BOARD_LABEL: Record<BoardKey, string> = {
  clients: '2. Clients', projects: '3. Projects', deliverables: 'Project deliverable', worklog: '4. Work Log', employees: '5. Employees',
  leads: '6. Ad Leads', payments: '7. Payments & Accounts', products: '1. Catalog', catalogItems: 'Catalog deliverable', ai: '8. AI Works',
  aiTasks: 'AI task', reminders: '9. Reminders',
};

export function relOptions(s: Snapshot) {
  return {
    employees: s.core.employees.filter((e) => e.status !== 'Inactive').map((e) => ({ id: e.id, name: e.name })).sort((a, b) => a.name.localeCompare(b.name)),
    clients: s.core.clients.map((c) => ({ id: c.id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name)),
    projects: s.projects.map((p) => ({ id: p.id, name: `${p.name} (${p.pid})` })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export { CATEGORIES };
