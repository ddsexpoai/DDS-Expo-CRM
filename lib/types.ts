export type Deliverable = {
  id: string;
  projectId: string;
  name: string;
  taskId: string;
  status: string;
  workType: string;
  assigneeIds: string[];
  due: string;
  dayNo: number | null;
  submittedIds: string[];
  posted: string;
  notes: string;
};

export type Project = {
  id: string;
  name: string;
  groupId: string;
  category: string;
  productId: string;
  pid: string;
  clientIds: string[];
  status: string;
  start: string;
  deadline: string;
  renewal: string;
  payStatus: string;
  teamIds: string[];
  scope: string;
  liveLink: string;
  vault: string;
  projectType: string;
  migrated: boolean;
  createdAt: string;
  deliverables: Deliverable[];
};

export type Client = {
  id: string;
  name: string;
  cid: string;
  contact: string;
  phone: string;
  email: string;
  businessType: string;
  city: string;
  status: string;
  since: string;
  groupId: string;
  projectIds: string[];
  createdAt: string;
  priority: string;
  notes: string;
};

export type Employee = {
  id: string;
  name: string;
  eid: string;
  groupId: string;
  type: string;
  status: string;
  payModel: string;
  dailyLimit: number | null;
  phone: string;
  email: string;
  pinHash: string;
  rate: string;
};

export type CatalogItem = { id: string; name: string; code: string; day: number; workType: string };
export type Product = {
  id: string;
  name: string;
  code: string;
  price: string;
  billing: string;
  status: string;
  deliverables: CatalogItem[];
};

export type WorkRow = {
  id: string;
  name: string;
  groupId: string;
  createdAt: string;
  projectIds: string[];
  employeeIds: string[];
  deliverableIds: string[];
  taskId: string;
  workType: string;
  status: string;
  due: string;
  workDate: string;
  start: string;
  end: string;
  link: string;
  token: number | null;
  changes: string;
  duration: number | null;
  posted: string;
  postedOn: string;
  revisions: number | null;
  pay: number | null;
  payout: string;
  comments: string;
  empName: string;
  clientName: string;
  source: string;
  hasFile: boolean;
};

export type Payment = {
  id: string;
  name: string;
  groupId: string;
  pid: string;
  date: string;
  amount: number;
  type: string;
  mode: string;
  clientIds: string[];
  projectIds: string[];
  employeeIds: string[];
  ref: string;
  period: string;
  notes: string;
};

export type Lead = {
  id: string;
  name: string;
  groupId: string;
  clientIds: string[];
  projectIds: string[];
  phone: string;
  city: string;
  source: string;
  date: string;
  status: string;
  followUp: string;
  email: string;
  handledBy: string;
  requirement: string;
  notes: string;
};

export type AiTask = {
  id: string;
  moduleId: string;
  name: string;
  taskId: string;
  assigneeIds: string[];
  status: string;
  due: string;
  amount: number | null;
  payment: string;
  submittedIds: string[];
  notes: string;
};

export type AiModule = {
  id: string;
  name: string;
  groupId: string;
  mid: string;
  stage: string;
  priority: string;
  contribution: string;
  leadIds: string[];
  teamIds: string[];
  start: string;
  target: string;
  amount: number | null;
  tools: string;
  link: string;
  notes: string;
  tasks: AiTask[];
};

export type Reminder = {
  id: string;
  name: string;
  due: string;
  time: string;
  status: string;
  priority: string;
  projectIds: string[];
  clientIds: string[];
  notes: string;
};

export type Core = { clients: Client[]; employees: Employee[]; products: Product[] };
export type Extra = { payments: Payment[]; leads: Lead[]; ai: AiModule[]; reminders: Reminder[]; leadGroups: { id: string; title: string }[] };
export type WorkLog = { rows: WorkRow[]; groups: { id: string; title: string }[] };

export type Snapshot = {
  projects: Project[];
  core: Core;
  extra: Extra;
  work: WorkLog;
};

export type ActionResult = { ok: boolean; message?: string; id?: string; redirectTo?: string };
