// What can be edited on each CRM board, and how each field is written to Monday.
import { B, C, L } from './config';

export type FieldType = 'name' | 'text' | 'long' | 'date' | 'status' | 'number' | 'link' | 'phone' | 'email' | 'dropdown' | 'relation' | 'hour';
export type RelTarget = 'employees' | 'clients' | 'projects';
export type Field = {
  key: string;
  label: string;
  type: FieldType;
  col: string;
  options?: readonly string[];
  target?: RelTarget;
  multi?: boolean;
  wide?: boolean;
  help?: string;
};
export type BoardKey =
  | 'clients' | 'projects' | 'deliverables' | 'worklog' | 'employees' | 'leads' | 'payments'
  | 'products' | 'catalogItems' | 'ai' | 'aiTasks' | 'reminders';

export const BOARD_ID: Record<BoardKey, number> = {
  clients: B.clients, projects: B.projects, deliverables: B.projectSub, worklog: B.worklog, employees: B.employees,
  leads: B.leads, payments: B.payments, products: B.catalog, catalogItems: B.catalogSub, ai: B.ai, aiTasks: B.aiSub,
  reminders: B.reminders,
};

/** Which shared copy of the data to refresh after a change on each board. */
export const BOARD_TAG: Record<BoardKey, 'core' | 'projects' | 'work' | 'extra'> = {
  clients: 'core', employees: 'core', products: 'core', catalogItems: 'core', projects: 'projects', deliverables: 'projects',
  worklog: 'work', leads: 'extra', payments: 'extra', ai: 'extra', aiTasks: 'extra', reminders: 'extra',
};

/** Board id (including subitem boards) -> cache tag, for live updates from Monday. */
export const TAG_BY_BOARD: Record<number, string> = Object.fromEntries(
  (Object.keys(BOARD_ID) as BoardKey[]).map((k) => [BOARD_ID[k], BOARD_TAG[k]]),
);

const name = (label = 'Name'): Field => ({ key: 'name', label, type: 'name', col: 'name' });

export const FIELDS: Record<BoardKey, Field[]> = {
  clients: [
    name('Business name'),
    { key: 'contact', label: 'Contact person', type: 'text', col: C.clients.contact },
    { key: 'phone', label: 'Phone', type: 'phone', col: C.clients.phone },
    { key: 'email', label: 'Email', type: 'email', col: C.clients.email },
    { key: 'businessType', label: 'Business type', type: 'text', col: C.clients.businessType },
    { key: 'city', label: 'City', type: 'text', col: C.clients.city },
    { key: 'status', label: 'Client status', type: 'status', col: C.clients.status, options: L.clientStatus },
    { key: 'priority', label: 'Priority', type: 'status', col: C.clients.priority, options: L.clientPriority },
    { key: 'since', label: 'Client since', type: 'date', col: C.clients.since },
    { key: 'notes', label: 'Notes', type: 'long', col: C.clients.notes, wide: true },
  ],
  projects: [
    name('Project name'),
    { key: 'client', label: 'Client', type: 'relation', col: C.projects.client, target: 'clients' },
    { key: 'status', label: 'Project status', type: 'status', col: C.projects.status, options: L.projectStatus },
    { key: 'payStatus', label: 'Payment status', type: 'status', col: C.projects.payStatus, options: L.payStatus },
    { key: 'start', label: 'Start date', type: 'date', col: C.projects.start },
    { key: 'deadline', label: 'Delivery deadline', type: 'date', col: C.projects.deadline },
    { key: 'renewal', label: 'Renewal date', type: 'date', col: C.projects.renewal },
    { key: 'liveLink', label: 'Live link', type: 'link', col: C.projects.live },
    { key: 'vault', label: 'Credentials vault link (no passwords here)', type: 'link', col: C.projects.vault },
    { key: 'projectType', label: 'Project type (custom work)', type: 'dropdown', col: C.projects.projectType },
    { key: 'scope', label: 'Scope / notes', type: 'long', col: C.projects.scope, wide: true },
  ],
  deliverables: [
    name('Deliverable'),
    { key: 'workType', label: 'Work type', type: 'status', col: C.sub.workType, options: L.deliverableTypes },
    { key: 'assignee', label: 'Assigned to', type: 'relation', col: C.sub.assignee, target: 'employees' },
    { key: 'due', label: 'Due date', type: 'date', col: C.sub.due },
    { key: 'status', label: 'Status', type: 'status', col: C.sub.status, options: L.taskStatus },
    { key: 'posted', label: 'Posted?', type: 'status', col: C.sub.posted, options: L.posted },
    { key: 'notes', label: 'Notes', type: 'text', col: C.sub.notes, wide: true },
  ],
  worklog: [
    name('Work'),
    { key: 'status', label: 'Status', type: 'status', col: C.wl.status, options: L.taskStatus },
    { key: 'pay', label: 'Price / pay (₹)', type: 'number', col: C.wl.pay },
    { key: 'payout', label: 'Payout', type: 'status', col: C.wl.payout, options: L.payout },
    { key: 'workType', label: 'Work type', type: 'status', col: C.wl.workType, options: L.workTypes },
    { key: 'workDate', label: 'Work date', type: 'date', col: C.wl.workDate },
    { key: 'start', label: 'Start time', type: 'hour', col: C.wl.start },
    { key: 'end', label: 'End time', type: 'hour', col: C.wl.end },
    { key: 'link', label: 'Live / post link', type: 'link', col: C.wl.link },
    { key: 'taskId', label: 'Task ID', type: 'text', col: C.wl.taskId },
    { key: 'clientName', label: 'Client / business name', type: 'text', col: C.wl.clientName },
    { key: 'token', label: 'Website token no.', type: 'number', col: C.wl.token },
    { key: 'duration', label: 'Video duration (sec)', type: 'number', col: C.wl.duration },
    { key: 'revisions', label: 'Revisions', type: 'number', col: C.wl.revisions },
    { key: 'posted', label: 'Posted?', type: 'status', col: C.wl.posted, options: L.posted },
    { key: 'changes', label: 'Change details / notes', type: 'long', col: C.wl.changes, wide: true },
    { key: 'comments', label: 'Admin comments', type: 'long', col: C.wl.comments, wide: true },
  ],
  employees: [
    name('Name'),
    { key: 'phone', label: 'Phone', type: 'phone', col: C.emp.phone },
    { key: 'email', label: 'Email', type: 'email', col: C.emp.email },
    { key: 'type', label: 'Employee type', type: 'status', col: C.emp.type, options: L.employeeType },
    { key: 'status', label: 'Status', type: 'status', col: C.emp.status, options: L.employeeStatus },
    { key: 'payModel', label: 'Pay model', type: 'status', col: C.emp.payModel, options: L.payModel },
    { key: 'dailyLimit', label: 'Daily work limit', type: 'number', col: C.emp.limit },
    { key: 'rate', label: 'Notes & rate card', type: 'long', col: C.emp.rate, wide: true },
  ],
  leads: [
    name('Lead name'),
    { key: 'phone', label: 'Phone', type: 'phone', col: C.leads.phone },
    { key: 'email', label: 'Email', type: 'text', col: C.leads.email },
    { key: 'city', label: 'City / area', type: 'text', col: C.leads.city },
    { key: 'source', label: 'Lead source', type: 'status', col: C.leads.source, options: L.leadSource },
    { key: 'date', label: 'Lead date', type: 'date', col: C.leads.date },
    { key: 'status', label: 'Lead status', type: 'status', col: C.leads.status, options: L.leadStatus },
    { key: 'followUp', label: 'Next follow-up', type: 'date', col: C.leads.followUp },
    { key: 'handledBy', label: 'Handled by', type: 'status', col: C.leads.handledBy, options: L.handledBy },
    { key: 'requirement', label: 'Requirement / form answers', type: 'long', col: C.leads.requirement, wide: true },
    { key: 'notes', label: 'Notes', type: 'text', col: C.leads.notes, wide: true },
  ],
  payments: [
    name('Entry'),
    { key: 'date', label: 'Date', type: 'date', col: C.pay.date },
    { key: 'amount', label: 'Amount (₹)', type: 'number', col: C.pay.amount },
    { key: 'type', label: 'Type', type: 'status', col: C.pay.type, options: L.payType },
    { key: 'mode', label: 'Mode', type: 'status', col: C.pay.mode, options: L.payMode },
    { key: 'ref', label: 'Reference / invoice no.', type: 'text', col: C.pay.ref },
    { key: 'period', label: 'Period covered', type: 'text', col: C.pay.period },
    { key: 'notes', label: 'Notes', type: 'long', col: C.pay.notes, wide: true },
  ],
  products: [
    name('Product'),
    { key: 'price', label: 'Price', type: 'text', col: C.catalog.price },
    { key: 'billing', label: 'Billing', type: 'status', col: C.catalog.billing, options: L.billing },
    { key: 'status', label: 'Product status', type: 'status', col: C.catalog.status, options: L.productStatus },
  ],
  catalogItems: [
    name('Deliverable'),
    { key: 'code', label: 'Task code', type: 'text', col: C.catalogSub.code },
    { key: 'day', label: 'Day no.', type: 'number', col: C.catalogSub.day },
    { key: 'workType', label: 'Work type', type: 'text', col: C.catalogSub.workType },
  ],
  ai: [
    name('Module'),
    { key: 'stage', label: 'Stage', type: 'status', col: C.ai.stage, options: L.aiStage },
    { key: 'priority', label: 'Priority', type: 'status', col: C.ai.priority, options: L.priority },
    { key: 'lead', label: 'Module lead', type: 'relation', col: C.ai.lead, target: 'employees' },
    { key: 'team', label: 'Team', type: 'relation', col: C.ai.team, target: 'employees', multi: true },
    { key: 'start', label: 'Start', type: 'date', col: C.ai.start },
    { key: 'target', label: 'Target date', type: 'date', col: C.ai.target },
    { key: 'amount', label: 'Module amount (₹)', type: 'number', col: C.ai.amount },
    { key: 'tools', label: 'AI tools used (comma separated)', type: 'dropdown', col: C.ai.tools },
    { key: 'link', label: 'Link', type: 'link', col: C.ai.link },
    { key: 'contribution', label: 'Our contribution', type: 'long', col: C.ai.contribution, wide: true },
    { key: 'notes', label: 'Notes', type: 'long', col: C.ai.notes, wide: true },
  ],
  aiTasks: [
    name('Task'),
    { key: 'assignee', label: 'Assigned to', type: 'relation', col: C.aiSub.assignee, target: 'employees' },
    { key: 'status', label: 'Status', type: 'status', col: C.aiSub.status, options: L.aiTaskStatus },
    { key: 'due', label: 'Due date', type: 'date', col: C.aiSub.due },
    { key: 'amount', label: 'Amount (₹)', type: 'number', col: C.aiSub.amount },
    { key: 'payment', label: 'Payment', type: 'status', col: C.aiSub.payment, options: L.payout },
    { key: 'notes', label: 'Notes', type: 'text', col: C.aiSub.notes, wide: true },
  ],
  reminders: [
    name('Reminder'),
    { key: 'due', label: 'Due date', type: 'date', col: C.reminders.due },
    { key: 'time', label: 'Time', type: 'hour', col: C.reminders.time },
    { key: 'priority', label: 'Priority', type: 'status', col: C.reminders.priority, options: L.priority },
    { key: 'status', label: 'Status', type: 'status', col: C.reminders.status, options: L.reminderStatus },
    { key: 'project', label: 'Project', type: 'relation', col: C.reminders.project, target: 'projects' },
    { key: 'client', label: 'Client', type: 'relation', col: C.reminders.client, target: 'clients' },
    { key: 'notes', label: 'Notes', type: 'long', col: C.reminders.notes, wide: true },
  ],
};

export type FieldValues = Record<string, string | string[]>;
export type RelOptions = Partial<Record<RelTarget, { id: string; name: string }[]>>;
