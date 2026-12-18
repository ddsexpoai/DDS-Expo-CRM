import 'server-only';
import { unstable_cache } from 'next/cache';
import { B, C, CATEGORIES, EMPLOYEE_GROUPS } from './config';
import { CVF, isMock, readBoards } from './monday';
import { mockSnapshot } from './mock';
import { hhmm } from './util';
import type {
  AiModule, AiTask, Client, Core, Deliverable, Employee, Extra, Lead, Payment, Product, Project, Reminder, Snapshot, WorkLog, WorkRow,
} from './types';

// How long everyone shares one copy of the data before monday is asked again.
// Saves made in the app refresh their part at once.
const REVALIDATE = 600;

type CVal = { id: string; text: string | null; linked_item_ids?: string[]; url?: string; url_text?: string; hour?: number | null; minute?: number | null };
type M = Record<string, CVal>;
const map = (cvs: CVal[] = []): M => Object.fromEntries(cvs.map((c) => [c.id, c]));
const t = (m: M, id: string) => (m[id]?.text ?? '').trim();
const rel = (m: M, id: string) => (m[id]?.linked_item_ids ?? []).map(String);
const num = (m: M, id: string) => {
  const v = parseFloat(t(m, id).replace(/,/g, ''));
  return Number.isFinite(v) ? v : null;
};
const day = (m: M, id: string) => t(m, id).slice(0, 10);
const url = (m: M, id: string) => m[id]?.url || (t(m, id).match(/https?:\/\/\S+/)?.[0] ?? '');
const ids = (cols: Record<string, string>) => JSON.stringify(Object.values(cols));
/** monday sometimes returns names with HTML entities (&amp;) */
const dec = (v: string = '') =>
  v.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");

const CAT_BY_GROUP: Record<string, (typeof CATEGORIES)[number]> = Object.fromEntries(CATEGORIES.map((c) => [c.group, c]));
const CAT_BY_PRODUCT: Record<string, (typeof CATEGORIES)[number]> = Object.fromEntries(CATEGORIES.map((c) => [c.productId, c]));

// ---------- projects (with deliverables)
const PROJECT_FIELDS = `id name created_at group { id } column_values(ids: ${ids(C.projects)}) { ${CVF} }
  subitems { id name column_values(ids: ${ids(C.sub)}) { ${CVF} } }`;

function shapeProject(it: any): Project {
  const m = map(it.column_values);
  const productId = rel(m, C.projects.product)[0] || CAT_BY_GROUP[it.group?.id]?.productId || '';
  const cat = CAT_BY_GROUP[it.group?.id] || CAT_BY_PRODUCT[productId];
  const deliverables: Deliverable[] = (it.subitems || []).map((s: any) => {
    const sm = map(s.column_values);
    return {
      id: String(s.id),
      projectId: String(it.id),
      name: dec(s.name),
      taskId: t(sm, C.sub.taskId),
      status: t(sm, C.sub.status) || 'Not started',
      workType: t(sm, C.sub.workType),
      assigneeIds: rel(sm, C.sub.assignee),
      due: day(sm, C.sub.due),
      dayNo: num(sm, C.sub.day),
      submittedIds: rel(sm, C.sub.submitted),
      posted: t(sm, C.sub.posted),
      notes: t(sm, C.sub.notes),
    };
  });
  return {
    id: String(it.id),
    name: dec(it.name),
    groupId: it.group?.id || '',
    category: cat?.name || 'Other',
    productId,
    pid: t(m, C.projects.pid),
    clientIds: rel(m, C.projects.client),
    status: t(m, C.projects.status) || 'Not started',
    start: day(m, C.projects.start),
    deadline: day(m, C.projects.deadline),
    renewal: day(m, C.projects.renewal),
    payStatus: t(m, C.projects.payStatus),
    teamIds: rel(m, C.projects.team),
    scope: t(m, C.projects.scope),
    liveLink: url(m, C.projects.live),
    vault: url(m, C.projects.vault),
    projectType: t(m, C.projects.projectType),
    migrated: !!t(m, C.projects.original) || !!m[C.projects.original]?.url,
    createdAt: (it.created_at || '').slice(0, 10),
    deliverables,
  };
}

async function loadProjects(): Promise<Project[]> {
  if (isMock()) return mockSnapshot().projects;
  const d = await readBoards([{ key: 'p', board: B.projects, fields: PROJECT_FIELDS, limit: 250 }]);
  return d.p.map(shapeProject);
}

// ---------- clients, employees, catalog
async function loadCore(): Promise<Core> {
  if (isMock()) return mockSnapshot().core;
  const d = await readBoards([
    { key: 'c', board: B.clients, fields: `id name created_at group { id } column_values(ids: ${ids(C.clients)}) { ${CVF} }` },
    { key: 'e', board: B.employees, fields: `id name group { id } column_values(ids: ${ids(C.emp)}) { ${CVF} }` },
    {
      key: 'k',
      board: B.catalog,
      fields: `id name column_values(ids: ${ids(C.catalog)}) { ${CVF} } subitems { id name column_values(ids: ${ids(C.catalogSub)}) { ${CVF} } }`,
    },
  ]);
  const clients: Client[] = d.c.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), cid: t(m, C.clients.cid), contact: t(m, C.clients.contact), phone: t(m, C.clients.phone),
      email: t(m, C.clients.email), businessType: t(m, C.clients.businessType), city: t(m, C.clients.city),
      status: t(m, C.clients.status), since: day(m, C.clients.since), groupId: it.group?.id || '',
      projectIds: rel(m, C.clients.projects), createdAt: (it.created_at || '').slice(0, 10),
      priority: t(m, C.clients.priority), notes: t(m, C.clients.notes),
    };
  });
  const employees: Employee[] = d.e.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), eid: t(m, C.emp.eid), groupId: it.group?.id || '',
      type: t(m, C.emp.type) || EMPLOYEE_GROUPS[it.group?.id] || '', status: t(m, C.emp.status),
      payModel: t(m, C.emp.payModel), dailyLimit: num(m, C.emp.limit), phone: t(m, C.emp.phone), email: t(m, C.emp.email),
      pinHash: t(m, C.emp.pin), rate: t(m, C.emp.rate),
    };
  });
  const products: Product[] = d.k.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), code: t(m, C.catalog.code), price: t(m, C.catalog.price), billing: t(m, C.catalog.billing),
      status: t(m, C.catalog.status),
      deliverables: (it.subitems || [])
        .map((s: any) => {
          const sm = map(s.column_values);
          return { id: String(s.id), name: dec(s.name), code: t(sm, C.catalogSub.code), day: num(sm, C.catalogSub.day) ?? 0, workType: t(sm, C.catalogSub.workType) };
        })
        .filter((x: any) => x.code)
        .sort((a: any, b: any) => a.day - b.day || a.code.localeCompare(b.code)),
    };
  });
  return { clients, employees, products };
}

// ---------- payments, ad leads, AI works
async function loadExtra(): Promise<Extra> {
  if (isMock()) return mockSnapshot().extra;
  const d = await readBoards([
    { key: 'p', board: B.payments, fields: `id name group { id } column_values(ids: ${ids(C.pay)}) { ${CVF} }` },
    { key: 'l', board: B.leads, fields: `id name group { id } created_at column_values(ids: ${ids(C.leads)}) { ${CVF} }` },
    {
      key: 'a',
      board: B.ai,
      fields: `id name group { id } column_values(ids: ${ids(C.ai)}) { ${CVF} } subitems { id name column_values(ids: ${ids(C.aiSub)}) { ${CVF} } }`,
    },
    { key: 'r', board: B.reminders, fields: `id name column_values(ids: ${ids(C.reminders)}) { ${CVF} }` },
  ], `lg: boards(ids: [${B.leads}]) { groups { id title } }`);
  const reminders: Reminder[] = d.r.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), due: day(m, C.reminders.due),
      time: hhmm(m[C.reminders.time]?.hour, m[C.reminders.time]?.minute), status: t(m, C.reminders.status) || 'Open',
      priority: t(m, C.reminders.priority), projectIds: rel(m, C.reminders.project), clientIds: rel(m, C.reminders.client),
      notes: t(m, C.reminders.notes),
    };
  });
  const leadGroups = ((d.__raw[0].lg?.[0]?.groups || []) as { id: string; title: string }[]).map((x) => ({ id: x.id, title: dec(x.title) }));
  const payments: Payment[] = d.p.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), groupId: it.group?.id || '', pid: t(m, C.pay.pid), date: day(m, C.pay.date),
      amount: num(m, C.pay.amount) ?? 0, type: t(m, C.pay.type), mode: t(m, C.pay.mode), clientIds: rel(m, C.pay.client),
      projectIds: rel(m, C.pay.project), employeeIds: rel(m, C.pay.employee), ref: t(m, C.pay.ref), period: t(m, C.pay.period),
      notes: t(m, C.pay.notes),
    };
  });
  const leads: Lead[] = d.l.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), groupId: it.group?.id || '', clientIds: rel(m, C.leads.client),
      projectIds: rel(m, C.leads.project), phone: t(m, C.leads.phone), city: t(m, C.leads.city), source: t(m, C.leads.source),
      date: day(m, C.leads.date) || (it.created_at || '').slice(0, 10), status: t(m, C.leads.status) || 'New',
      followUp: day(m, C.leads.followUp), email: t(m, C.leads.email), handledBy: t(m, C.leads.handledBy),
      requirement: t(m, C.leads.requirement), notes: t(m, C.leads.notes),
    };
  });
  const ai: AiModule[] = d.a.map((it: any) => {
    const m = map(it.column_values);
    const tasks: AiTask[] = (it.subitems || []).map((s: any) => {
      const sm = map(s.column_values);
      return {
        id: String(s.id), moduleId: String(it.id), name: dec(s.name), taskId: t(sm, C.aiSub.taskId), assigneeIds: rel(sm, C.aiSub.assignee),
        status: t(sm, C.aiSub.status) || 'Not started', due: day(sm, C.aiSub.due), amount: num(sm, C.aiSub.amount),
        payment: t(sm, C.aiSub.payment), submittedIds: rel(sm, C.aiSub.submitted), notes: t(sm, C.aiSub.notes),
      };
    });
    return {
      id: String(it.id), name: dec(it.name), groupId: it.group?.id || '', mid: t(m, C.ai.mid), stage: t(m, C.ai.stage) || 'Idea',
      priority: t(m, C.ai.priority), contribution: t(m, C.ai.contribution), leadIds: rel(m, C.ai.lead), teamIds: rel(m, C.ai.team),
      start: day(m, C.ai.start), target: day(m, C.ai.target), amount: num(m, C.ai.amount), tools: t(m, C.ai.tools),
      link: url(m, C.ai.link), notes: t(m, C.ai.notes), tasks,
    };
  });
  return { payments, leads, ai, reminders, leadGroups };
}

// ---------- work log
async function loadWork(): Promise<WorkLog> {
  if (isMock()) return mockSnapshot().work;
  const d = await readBoards(
    [{ key: 'w', board: B.worklog, fields: `id name created_at group { id } column_values(ids: ${ids(C.wl)}) { ${CVF} }` }],
    `wg: boards(ids: [${B.worklog}]) { groups { id title } }`,
  );
  const g = { boards: d.__raw[0].wg };
  const rows: WorkRow[] = d.w.map((it: any) => {
    const m = map(it.column_values);
    return {
      id: String(it.id), name: dec(it.name), groupId: it.group?.id || '', createdAt: (it.created_at || '').slice(0, 10),
      projectIds: rel(m, C.wl.project), employeeIds: rel(m, C.wl.employee), deliverableIds: rel(m, C.wl.deliverable),
      taskId: t(m, C.wl.taskId), workType: t(m, C.wl.workType), status: t(m, C.wl.status), due: day(m, C.wl.due),
      workDate: day(m, C.wl.workDate) || (it.created_at || '').slice(0, 10),
      start: hhmm(m[C.wl.start]?.hour, m[C.wl.start]?.minute) || t(m, C.wl.start),
      end: hhmm(m[C.wl.end]?.hour, m[C.wl.end]?.minute) || t(m, C.wl.end),
      link: url(m, C.wl.link), token: num(m, C.wl.token), changes: t(m, C.wl.changes), duration: num(m, C.wl.duration),
      posted: t(m, C.wl.posted), postedOn: t(m, C.wl.postedOn), revisions: num(m, C.wl.revisions), pay: num(m, C.wl.pay),
      payout: t(m, C.wl.payout), comments: t(m, C.wl.comments), empName: t(m, C.wl.empName), clientName: t(m, C.wl.clientName),
      source: t(m, C.wl.source), hasFile: !!t(m, C.wl.file),
    };
  });
  return { rows, groups: (g.boards[0].groups as { id: string; title: string }[]).map((x) => ({ id: x.id, title: dec(x.title) })) };
}

export const getProjects = unstable_cache(loadProjects, ['projects-v1'], { revalidate: REVALIDATE, tags: ['projects'] });
export const getCore = unstable_cache(loadCore, ['core-v1'], { revalidate: REVALIDATE, tags: ['core'] });
export const getExtra = unstable_cache(loadExtra, ['extra-v1'], { revalidate: REVALIDATE, tags: ['extra'] });
export const getWork = unstable_cache(loadWork, ['work-v1'], { revalidate: REVALIDATE, tags: ['work'] });

/** Straight from monday, skipping the shared copy (used by the daily reminder email). */
export async function getFreshSnapshot(): Promise<Snapshot> {
  const [projects, core, extra, work] = await Promise.all([loadProjects(), loadCore(), loadExtra(), loadWork()]);
  return { projects, core, extra, work };
}

export async function getSnapshot(): Promise<Snapshot> {
  const [projects, core, extra, work] = await Promise.all([getProjects(), getCore(), getExtra(), getWork()]);
  return { projects, core, extra, work };
}
