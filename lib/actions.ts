'use server';

import { revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { employeeSession, endSession, pinHash, requireAdmin, requireMember, safeEqual, startSession } from './auth';
import { AI_GROUPS, B, C, CATEGORIES, CLIENT_GROUPS, MAX_UPLOAD_BYTES, PAYMENT_GROUPS, WORKLOG_INBOX } from './config';
import { getCore, getExtra, getProjects, getWork } from './data';
import { aiProgress } from './metrics';
import { MondayError, batchMutations, cv, gql, isMock, readBoards, uploadFile } from './monday';
import type { ActionResult, AiModule } from './types';
import { addDays, digits, fmtDate, phoneKey, similarName, todayIST } from './util';

// ---------- helpers
const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const n = (f: FormData, k: string) => {
  const v = parseFloat(s(f, k).replace(/,/g, ''));
  return Number.isFinite(v) ? v : null;
};
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const rel = (ids: (string | number)[]) => ({ item_ids: [...new Set(ids.map(Number).filter(Boolean))] });
const SAMPLE: ActionResult = { ok: true, message: 'Sample-data mode: nothing was saved to Monday.' };

function fail(e: unknown): ActionResult {
  if (e && typeof e === 'object' && 'digest' in e && String((e as any).digest).startsWith('NEXT_REDIRECT')) throw e;
  const msg = e instanceof MondayError || e instanceof Error ? e.message : 'Something went wrong. Try again.';
  return { ok: false, message: msg };
}
function refresh(...tags: string[]) {
  for (const t of tags) revalidateTag(t);
}
function maxNum(values: string[], re: RegExp) {
  return values.reduce((m, v) => {
    const x = re.exec(v || '');
    return x ? Math.max(m, Number(x[1])) : m;
  }, 0);
}
function phoneValue(raw: string) {
  let d = digits(raw);
  if (d.length === 10) d = '91' + d;
  return d ? { phone: d, countryShortName: 'IN' } : null;
}
function hourValue(v: string) {
  const m = /^(\d{1,2}):(\d{2})/.exec(v);
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
}
async function freshIds(which: ('projects' | 'clients' | 'payments')[]) {
  const specs = [] as { key: string; board: number; fields: string }[];
  if (which.includes('projects'))
    specs.push({ key: 'p', board: B.projects, fields: `id column_values(ids: ["${C.projects.pid}"]) { text }` });
  if (which.includes('clients'))
    specs.push({
      key: 'c',
      board: B.clients,
      fields: `id column_values(ids: ["${C.clients.cid}"]) { id text }`,
    });
  if (which.includes('payments'))
    specs.push({ key: 'y', board: B.payments, fields: `id column_values(ids: ["${C.pay.pid}"]) { text }` });
  const d = await readBoards(specs);
  const texts = (k: string, col = 0) => (d[k] || []).map((it: any) => it.column_values[col]?.text || '');
  const cidCol = (it: any) => it.column_values.find((c: any) => c.id === C.clients.cid)?.text || '';
  return {
    nextProject: maxNum(texts('p'), /DDS-P-(\d+)/) + 1,
    nextClient: maxNum((d.c || []).map(cidCol), /DDS-C-(\d+)/) + 1,
    nextPayment: maxNum(texts('y'), /PAY-(\d+)/) + 1,
  };
}

// ---------- sign in / out
export async function login(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  const mode = s(f, 'mode');
  try {
    if (mode === 'admin') {
      const want = process.env.ADMIN_PASSWORD || (isMock() ? 'admin' : '');
      if (!want) return { ok: false, message: 'ADMIN_PASSWORD is not set in the Vercel settings.' };
      if (!safeEqual(s(f, 'password'), want)) {
        await new Promise((r) => setTimeout(r, 800));
        return { ok: false, message: 'Wrong password.' };
      }
      await startSession({ role: 'admin' });
    } else {
      const { employees } = await getCore();
      const e = employees.find((x) => x.id === s(f, 'employee'));
      if (!e) return { ok: false, message: 'Choose your name.' };
      const pin = s(f, 'pin');
      const good = e.pinHash ? safeEqual(pinHash(e.id, pin), e.pinHash) : isMock() && pin === '1234';
      if (!e.pinHash && !isMock()) return { ok: false, message: 'No PIN has been set for you yet. Ask the admin.' };
      if (!good) {
        await new Promise((r) => setTimeout(r, 800));
        return { ok: false, message: 'Wrong PIN.' };
      }
      await startSession(employeeSession(e));
    }
  } catch (e) {
    return fail(e);
  }
  redirect(mode === 'admin' ? '/admin' : '/me');
}

export async function logout() {
  await endSession();
  redirect('/login');
}

export async function refreshData() {
  await requireAdmin();
  refresh('projects', 'core', 'extra', 'work');
}

// ---------- clients
type NewClient = { name: string; contact: string; phone: string; email: string; businessType: string; city: string };

async function createClientItem(c: NewClient, cidNumber: number): Promise<string> {
  const values: Record<string, unknown> = {
    [C.clients.cid]: `DDS-C-${String(cidNumber).padStart(3, '0')}`,
    [C.clients.status]: { label: 'Active' },
    [C.clients.since]: { date: todayIST() },
  };
  if (c.contact) values[C.clients.contact] = c.contact;
  const ph = phoneValue(c.phone);
  if (ph) values[C.clients.phone] = ph;
  if (c.email) values[C.clients.email] = { email: c.email, text: c.email };
  if (c.businessType) values[C.clients.businessType] = c.businessType;
  if (c.city) values[C.clients.city] = c.city;
  const d = await gql<any>(
    `mutation { create_item(board_id: ${B.clients}, group_id: "${CLIENT_GROUPS.active}", item_name: ${JSON.stringify(c.name)}, column_values: ${cv(values)}, create_labels_if_missing: true) { id } }`,
  );
  return String(d.create_item.id);
}

async function duplicateClient(c: NewClient) {
  const { clients } = await getCore();
  const pk = phoneKey(c.phone);
  return clients.find((x) => (pk.length >= 10 && phoneKey(x.phone) === pk) || similarName(x.name, c.name));
}

function readNewClient(f: FormData): NewClient {
  return {
    name: s(f, 'newName'), contact: s(f, 'newContact'), phone: s(f, 'newPhone'), email: s(f, 'newEmail'),
    businessType: s(f, 'newBusinessType'), city: s(f, 'newCity'),
  };
}

export async function createClient(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const c = readNewClient(f);
  if (!c.name) return { ok: false, message: 'Enter the business name.' };
  if (digits(c.phone).length < 10) return { ok: false, message: 'Enter a 10-digit phone number.' };
  let id = '';
  try {
    const dup = await duplicateClient(c);
    if (dup && s(f, 'force') !== '1')
      return { ok: false, message: `"${dup.name}" (${dup.cid || 'no ID'}, ${dup.phone || 'no phone'}) looks like the same client. Tick "It's a different business" to add anyway.` };
    if (isMock()) return SAMPLE;
    const ids = await freshIds(['clients']);
    id = await createClientItem(c, ids.nextClient);
    refresh('core');
  } catch (e) {
    return fail(e);
  }
  redirect(`/admin/clients/${id}?created=1`);
}

// ---------- projects
export async function createProject(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  let projectId = '';
  try {
    const { clients, products, employees } = await getCore();
    const product = products.find((p) => p.id === s(f, 'productId'));
    const cat = CATEGORIES.find((c) => c.productId === s(f, 'productId'));
    if (!product || !cat) return { ok: false, message: 'Choose a category.' };
    const start = s(f, 'start') || todayIST();
    if (!isDate(start)) return { ok: false, message: 'Enter a valid start date.' };

    let clientId = s(f, 'clientId');
    const nc = readNewClient(f);
    if (!clientId && !nc.name) return { ok: false, message: 'Choose the client or add a new one.' };
    if (!clientId) {
      if (digits(nc.phone).length < 10) return { ok: false, message: 'Enter the new client’s 10-digit phone number.' };
      const dup = await duplicateClient(nc);
      if (dup && s(f, 'force') !== '1')
        return { ok: false, message: `"${dup.name}" (${dup.cid || 'no ID'}) looks like the same client. Pick it from the search, or tick "It's a different business".` };
    }
    if (isMock()) return SAMPLE;

    const ids = await freshIds(['projects', 'clients']);
    if (!clientId) clientId = await createClientItem(nc, ids.nextClient);
    const clientName = clients.find((c) => c.id === clientId)?.name || nc.name;
    const pid = `DDS-P-${String(ids.nextProject).padStart(4, '0')}`;

    // assignees chosen per work type
    const assign: Record<string, string> = {};
    for (const [k, v] of f.entries()) if (k.startsWith('assign:') && v) assign[k.slice(7)] = String(v);
    const validEmp = new Set(employees.map((e) => e.id));

    const items = product.deliverables.map((t) => ({ ...t, due: addDays(start, t.day), who: validEmp.has(assign[t.workType]) ? assign[t.workType] : '' }));
    const deadline = items.reduce((m, x) => (x.due > m ? x.due : m), start);
    const team = [...new Set(items.map((x) => x.who).filter(Boolean))];

    const values: Record<string, unknown> = {
      [C.projects.pid]: pid,
      [C.projects.client]: rel([clientId]),
      [C.projects.product]: rel([product.id]),
      [C.projects.status]: { label: s(f, 'status') || 'Not started' },
      [C.projects.start]: { date: start },
      [C.projects.deadline]: { date: s(f, 'deadline') && isDate(s(f, 'deadline')) ? s(f, 'deadline') : deadline },
      [C.projects.payStatus]: { label: 'Pending' },
    };
    if (team.length) values[C.projects.team] = rel(team);
    if (s(f, 'scope')) values[C.projects.scope] = { text: s(f, 'scope') };
    if (s(f, 'projectType')) values[C.projects.projectType] = { labels: [s(f, 'projectType')] };
    if (cat.code === 'WEB') values[C.projects.renewal] = { date: addDays(start, 365) };
    const name = s(f, 'name') || `${clientName} · ${cat.name}`;

    const d = await gql<any>(
      `mutation { create_item(board_id: ${B.projects}, group_id: "${cat.group}", item_name: ${JSON.stringify(name)}, column_values: ${cv(values)}, create_labels_if_missing: true) { id } }`,
    );
    projectId = String(d.create_item.id);

    const parts = items.map((x) => {
      const v: Record<string, unknown> = {
        [C.sub.taskId]: `${pid}-${x.code}`,
        [C.sub.status]: { label: 'Not started' },
        [C.sub.due]: { date: x.due },
        [C.sub.day]: String(x.day),
      };
      if (x.workType) v[C.sub.workType] = { label: x.workType };
      if (x.who) v[C.sub.assignee] = rel([x.who]);
      return `create_subitem(parent_item_id: ${projectId}, item_name: ${JSON.stringify(x.name)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id }`;
    });
    // the client's Projects column is the other side of the project's Client link, so Monday fills it in
    await batchMutations(parts);
    refresh('projects', 'core');
  } catch (e) {
    return fail(e);
  }
  redirect(`/admin/projects/${projectId}?created=1`);
}

export async function updateProject(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = s(f, 'projectId');
  const v: Record<string, unknown> = {};
  for (const [field, col] of [
    ['status', C.projects.status],
    ['payStatus', C.projects.payStatus],
  ] as const)
    if (f.has(field)) v[col] = { label: s(f, field) };
  for (const [field, col] of [
    ['start', C.projects.start],
    ['deadline', C.projects.deadline],
    ['renewal', C.projects.renewal],
  ] as const)
    if (f.has(field)) v[col] = isDate(s(f, field)) ? { date: s(f, field) } : null;
  if (f.has('liveLink')) v[C.projects.live] = s(f, 'liveLink') ? { url: s(f, 'liveLink'), text: 'Live link' } : null;
  if (f.has('scope')) v[C.projects.scope] = { text: s(f, 'scope') };
  try {
    if (isMock()) return SAMPLE;
    await gql(`mutation { change_multiple_column_values(board_id: ${B.projects}, item_id: ${Number(id)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`);
    refresh('projects');
    return { ok: true, message: 'Saved to Monday.' };
  } catch (e) {
    return fail(e);
  }
}

export async function updateDeliverable(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const subId = s(f, 'subId');
  const projectId = s(f, 'projectId');
  const v: Record<string, unknown> = {};
  if (f.has('assignee')) v[C.sub.assignee] = rel(s(f, 'assignee') ? [s(f, 'assignee')] : []);
  if (f.has('due')) v[C.sub.due] = isDate(s(f, 'due')) ? { date: s(f, 'due') } : null;
  if (f.has('status')) v[C.sub.status] = { label: s(f, 'status') };
  try {
    if (isMock()) return SAMPLE;
    const parts = [`change_multiple_column_values(board_id: ${B.projectSub}, item_id: ${Number(subId)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id }`];
    if (s(f, 'assignee')) {
      const p = (await getProjects()).find((x) => x.id === projectId);
      if (p && !p.teamIds.includes(s(f, 'assignee')))
        parts.push(`change_multiple_column_values(board_id: ${B.projects}, item_id: ${Number(projectId)}, column_values: ${cv({ [C.projects.team]: rel([...p.teamIds, s(f, 'assignee')]) })}) { id }`);
    }
    await batchMutations(parts);
    refresh('projects');
    return { ok: true, message: 'Saved.' };
  } catch (e) {
    return fail(e);
  }
}

// ---------- work submissions
function findGroup(groups: { id: string; title: string }[], name: string) {
  return groups.find((g) => g.title === name) || groups.find((g) => g.id !== WORKLOG_INBOX && similarName(g.title, name));
}

export async function submitWork(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  const { employee: me, isAdmin } = await requireMember(s(f, 'as'));
  if (!me) return { ok: false, message: 'Choose who did this work.' };
  const taskRef = s(f, 'task');
  const status = s(f, 'status') === 'In progress' ? 'In progress' : 'Submitted';
  const workDate = s(f, 'workDate') || todayIST();
  const start = s(f, 'start'), end = s(f, 'end');
  const link = s(f, 'link');
  const notes = s(f, 'changes');
  const file = f.get('file');
  const hasFile = file instanceof File && file.size > 0;

  if (!taskRef) return { ok: false, message: 'Choose the task you worked on.' };
  if (!isDate(workDate)) return { ok: false, message: 'Enter the work date.' };
  if (!hourValue(start) || !hourValue(end)) return { ok: false, message: 'Enter the start and end time.' };
  if (link && !/^https?:\/\//i.test(link)) return { ok: false, message: 'The link must start with http:// or https://' };
  if (hasFile && (file as File).size > MAX_UPLOAD_BYTES)
    return { ok: false, message: 'The file is bigger than 4 MB. Upload it to Google Drive or YouTube and paste the link instead.' };
  if (status === 'Submitted' && !hasFile && !link && !notes)
    return { ok: false, message: 'Add the file, a link, or a note of what you did.' };

  try {
    const [projects, extra, work, core] = await Promise.all([getProjects(), getExtra(), getWork(), getCore()]);
    let project = null as null | (typeof projects)[number];
    let deliverable = null as null | (typeof projects)[number]['deliverables'][number];
    let aiTask = null as null | AiModule['tasks'][number];
    let aiModule = null as null | AiModule;
    if (taskRef.startsWith('p:')) {
      for (const p of projects) {
        const d = p.deliverables.find((x) => x.id === taskRef.slice(2));
        if (d) { project = p; deliverable = d; break; }
      }
      if (!deliverable) return { ok: false, message: 'That task was not found. Refresh the page and try again.' };
    } else if (taskRef.startsWith('a:')) {
      for (const m of extra.ai) {
        const x = m.tasks.find((t) => t.id === taskRef.slice(2));
        if (x) { aiModule = m; aiTask = x; break; }
      }
      if (!aiTask) return { ok: false, message: 'That AI task was not found. Refresh the page and try again.' };
    } else if (s(f, 'projectId')) {
      project = projects.find((p) => p.id === s(f, 'projectId')) || null;
    }
    const workType = s(f, 'workType') || deliverable?.workType || 'Other';
    const clientName = project
      ? core.clients.find((c) => project!.clientIds.includes(c.id))?.name || project.name.split(' · ')[0]
      : aiModule ? 'DDS Expo (AI Works)' : s(f, 'clientName');
    const title = deliverable?.name || aiTask?.name || s(f, 'title') || `${workType}${clientName ? ' · ' + clientName : ''}`;

    if (isMock()) return SAMPLE;

    let group = findGroup(work.groups, me.name)?.id;
    if (!group) {
      const g = await gql<any>(`mutation { create_group(board_id: ${B.worklog}, group_name: ${JSON.stringify(me.name)}) { id } }`);
      group = String(g.create_group.id);
    }

    const v: Record<string, unknown> = {
      [C.wl.employee]: rel([me.id]),
      [C.wl.workType]: { label: workType === 'Payment' ? 'Other' : workType },
      [C.wl.status]: { label: status },
      [C.wl.workDate]: { date: workDate },
      [C.wl.start]: hourValue(start),
      [C.wl.end]: hourValue(end),
      [C.wl.empName]: { label: me.name },
      [C.wl.source]: { label: isAdmin ? 'Added by admin' : 'App' },
    };
    if (project) v[C.wl.project] = rel([project.id]);
    if (deliverable) {
      v[C.wl.deliverable] = rel([deliverable.id]);
      v[C.wl.taskId] = deliverable.taskId;
      if (deliverable.due) v[C.wl.due] = { date: deliverable.due };
    }
    if (aiTask) {
      v[C.wl.taskId] = aiTask.taskId;
      if (aiTask.due) v[C.wl.due] = { date: aiTask.due };
    }
    if (clientName) v[C.wl.clientName] = clientName;
    if (link) v[C.wl.link] = { url: link, text: 'Open work' };
    if (notes) v[C.wl.changes] = { text: notes };
    for (const [field, col] of [['token', C.wl.token], ['duration', C.wl.duration], ['revisions', C.wl.revisions]] as const)
      if (n(f, field) !== null) v[col] = String(n(f, field));
    if (s(f, 'posted')) v[C.wl.posted] = { label: s(f, 'posted') };
    const postedOn = f.getAll('postedOn').map(String).filter(Boolean);
    if (postedOn.length) v[C.wl.postedOn] = { labels: postedOn };

    const created = await gql<any>(
      `mutation { create_item(board_id: ${B.worklog}, group_id: "${group}", item_name: ${JSON.stringify(title.slice(0, 250))}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`,
    );
    const rowId = String(created.create_item.id);
    if (hasFile) await uploadFile(rowId, C.wl.file, file as File);

    // the deliverable / AI task follows the submission
    const parts: string[] = [];
    if (deliverable && project) {
      // "Submitted work" on the deliverable is the other side of the row's Deliverable link: Monday fills it in
      const dv: Record<string, unknown> = {};
      if (deliverable.status !== 'Approved') dv[C.sub.status] = { label: status };
      if (!deliverable.assigneeIds.length) dv[C.sub.assignee] = rel([me.id]);
      if (Object.keys(dv).length) parts.push(`change_multiple_column_values(board_id: ${B.projectSub}, item_id: ${deliverable.id}, column_values: ${cv(dv)}) { id }`);
      if (!project.teamIds.includes(me.id))
        parts.push(`change_multiple_column_values(board_id: ${B.projects}, item_id: ${project.id}, column_values: ${cv({ [C.projects.team]: rel([...project.teamIds, me.id]) })}) { id }`);
    }
    if (aiTask && aiModule) {
      const av: Record<string, unknown> = { [C.aiSub.submitted]: rel([...aiTask.submittedIds, rowId]) };
      if (aiTask.status !== 'Approved') av[C.aiSub.status] = { label: status };
      if (!aiTask.assigneeIds.length) av[C.aiSub.assignee] = rel([me.id]);
      parts.push(`change_multiple_column_values(board_id: ${B.aiSub}, item_id: ${aiTask.id}, column_values: ${cv(av)}) { id }`);
    }
    if (parts.length) await batchMutations(parts);
    refresh('work', 'projects', 'extra');
  } catch (e) {
    return fail(e);
  }
  redirect(isAdmin ? `/me?as=${me.id}&saved=1` : '/me?saved=1');
}

export async function reviewWork(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const rowId = s(f, 'rowId');
  const decision = s(f, 'decision');
  const pay = n(f, 'pay');
  const comment = s(f, 'comment');
  if (decision === 'rework' && !comment) return { ok: false, message: 'Write what needs to change.' };
  try {
    const [work, projects, extra, core] = await Promise.all([getWork(), getProjects(), getExtra(), getCore()]);
    const row = work.rows.find((r) => r.id === rowId);
    if (!row) return { ok: false, message: 'This submission was not found. Refresh the page.' };
    if (isMock()) return SAMPLE;
    const label = decision === 'approve' ? 'Approved' : 'Rework';
    const emp = core.employees.find((e) => row.employeeIds.includes(e.id) || similarName(e.name, row.empName));
    if (decision === 'approve' && pay === null && !/^monthly salary$/i.test(emp?.payModel || ''))
      return { ok: false, message: 'Enter the price for this work before approving (0 if there is no extra pay).' };
    const v: Record<string, unknown> = { [C.wl.status]: { label } };
    if (decision === 'approve') {
      if (pay !== null) v[C.wl.pay] = String(pay);
      v[C.wl.payout] = { label: (pay || 0) > 0 ? 'Unpaid' : /salary/i.test(emp?.payModel || '') ? 'No pay (salary)' : 'Unpaid' };
    }
    if (comment) v[C.wl.comments] = { text: [row.comments, `${fmtDate(todayIST())}: ${comment}`].filter(Boolean).join('\n') };
    const parts = [`change_multiple_column_values(board_id: ${B.worklog}, item_id: ${row.id}, column_values: ${cv(v)}, create_labels_if_missing: true) { id }`];
    const subId = row.deliverableIds[0];
    const inProjects = subId && projects.some((p) => p.deliverables.some((d) => d.id === subId));
    if (inProjects) parts.push(`change_multiple_column_values(board_id: ${B.projectSub}, item_id: ${subId}, column_values: ${cv({ [C.sub.status]: { label } })}) { id }`);
    if (row.taskId.toUpperCase().startsWith('AI-')) {
      for (const m of extra.ai) {
        const t = m.tasks.find((x) => x.taskId.toUpperCase() === row.taskId.toUpperCase());
        if (!t) continue;
        const tv: Record<string, unknown> = { [C.aiSub.status]: { label } };
        if (decision === 'approve' && pay !== null && t.amount === null) tv[C.aiSub.amount] = String(pay);
        parts.push(`change_multiple_column_values(board_id: ${B.aiSub}, item_id: ${t.id}, column_values: ${cv(tv)}) { id }`);
        const updated = { ...m, tasks: m.tasks.map((x) => (x.id === t.id ? { ...x, status: label } : x)) };
        parts.push(aiRollup(updated));
      }
    }
    await batchMutations(parts);
    refresh('work', 'projects', 'extra');
    return { ok: true, message: decision === 'approve' ? 'Approved.' : 'Sent back for rework.' };
  } catch (e) {
    return fail(e);
  }
}

// ---------- accounts
export async function recordPayment(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const kind = s(f, 'kind');
  const amount = n(f, 'amount');
  const date = s(f, 'date') || todayIST();
  if (!amount || amount <= 0) return { ok: false, message: 'Enter the amount.' };
  if (!isDate(date)) return { ok: false, message: 'Enter a valid date.' };
  try {
    const [core, projects, work] = await Promise.all([getCore(), getProjects(), getWork()]);
    const v: Record<string, unknown> = { [C.pay.date]: { date }, [C.pay.amount]: String(amount) };
    if (s(f, 'mode')) v[C.pay.mode] = { label: s(f, 'mode') };
    if (s(f, 'ref')) v[C.pay.ref] = s(f, 'ref');
    if (s(f, 'notes')) v[C.pay.notes] = { text: s(f, 'notes') };
    let group: string = PAYMENT_GROUPS.received, name = '';
    const extraParts: string[] = [];
    if (kind === 'in') {
      const client = core.clients.find((c) => c.id === s(f, 'clientId'));
      if (!client) return { ok: false, message: 'Choose the client who paid.' };
      const project = projects.find((p) => p.id === s(f, 'projectId'));
      v[C.pay.type] = { label: 'Client payment in' };
      v[C.pay.client] = rel([client.id]);
      if (project) v[C.pay.project] = rel([project.id]);
      name = `${client.name}${project ? ' · ' + (project.name.split(' · ')[1] || project.pid) : ''}`;
      if (project && s(f, 'payStatus'))
        extraParts.push(`change_multiple_column_values(board_id: ${B.projects}, item_id: ${project.id}, column_values: ${cv({ [C.projects.payStatus]: { label: s(f, 'payStatus') } })}) { id }`);
    } else if (kind === 'payout') {
      const emp = core.employees.find((e) => e.id === s(f, 'employeeId'));
      if (!emp) return { ok: false, message: 'Choose the employee.' };
      group = PAYMENT_GROUPS.payouts;
      v[C.pay.type] = { label: 'Employee payout' };
      v[C.pay.employee] = rel([emp.id]);
      if (s(f, 'period')) v[C.pay.period] = s(f, 'period');
      name = `Payout · ${emp.name}`;
      const rowIds = f.getAll('rows').map(String);
      const valid = new Set(work.rows.map((r) => r.id));
      for (const r of rowIds.filter((x) => valid.has(x)))
        extraParts.push(`change_multiple_column_values(board_id: ${B.worklog}, item_id: ${r}, column_values: ${cv({ [C.wl.payout]: { label: 'Paid' } })}) { id }`);
    } else {
      group = PAYMENT_GROUPS.expenses;
      v[C.pay.type] = { label: s(f, 'type') || 'Other expense' };
      name = s(f, 'name') || s(f, 'type') || 'Expense';
    }
    if (isMock()) return SAMPLE;
    const ids = await freshIds(['payments']);
    v[C.pay.pid] = `PAY-${String(ids.nextPayment).padStart(4, '0')}`;
    await gql(
      `mutation { create_item(board_id: ${B.payments}, group_id: "${group}", item_name: ${JSON.stringify(name)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`,
    );
    if (extraParts.length) await batchMutations(extraParts);
    refresh('extra', 'work', 'projects');
    return { ok: true, message: `Saved as PAY-${String(ids.nextPayment).padStart(4, '0')}.` };
  } catch (e) {
    return fail(e);
  }
}

// ---------- team
export async function setPin(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = s(f, 'employeeId');
  const pin = s(f, 'pin');
  if (!/^\d{6}$/.test(pin)) return { ok: false, message: 'The PIN must be 6 digits.' };
  try {
    if (isMock()) return SAMPLE;
    await gql(`mutation { change_multiple_column_values(board_id: ${B.employees}, item_id: ${Number(id)}, column_values: ${cv({ [C.emp.pin]: pinHash(id, pin) })}) { id } }`);
    refresh('core');
    return { ok: true, message: 'PIN set. Old sign-ins for this person end within 10 minutes.' };
  } catch (e) {
    return fail(e);
  }
}

export async function updateEmployee(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = s(f, 'employeeId');
  const v: Record<string, unknown> = {};
  if (f.has('dailyLimit')) v[C.emp.limit] = n(f, 'dailyLimit') === null ? '' : String(n(f, 'dailyLimit'));
  if (s(f, 'type')) v[C.emp.type] = { label: s(f, 'type') };
  if (s(f, 'status')) v[C.emp.status] = { label: s(f, 'status') };
  try {
    if (isMock()) return SAMPLE;
    await gql(`mutation { change_multiple_column_values(board_id: ${B.employees}, item_id: ${Number(id)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`);
    refresh('core');
    return { ok: true, message: 'Saved.' };
  } catch (e) {
    return fail(e);
  }
}

// ---------- AI works
function aiRollup(m: AiModule): string {
  const p = aiProgress(m);
  const team = [...new Set([...m.teamIds, ...m.leadIds, ...m.tasks.flatMap((t) => t.assigneeIds)])];
  const v: Record<string, unknown> = {
    [C.ai.tasksAmount]: String(p.amount),
    [C.ai.paidOut]: String(p.paid),
    [C.ai.progress]: String(p.pct),
    [C.ai.tasksText]: `${p.done} of ${p.total} done`,
  };
  if (team.length) v[C.ai.team] = rel(team);
  return `change_multiple_column_values(board_id: ${B.ai}, item_id: ${m.id}, column_values: ${cv(v)}) { id }`;
}

export async function createAiModule(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const name = s(f, 'name');
  const group = AI_GROUPS.find((g) => g.group === s(f, 'group'))?.group;
  if (!name) return { ok: false, message: 'Name the module.' };
  if (!group) return { ok: false, message: 'Choose the module type.' };
  try {
    const { ai } = await getExtra();
    const mid = `AI-${String(maxNum(ai.map((m) => m.mid), /AI-(\d+)/) + 1).padStart(3, '0')}`;
    const v: Record<string, unknown> = {
      [C.ai.mid]: mid,
      [C.ai.stage]: { label: s(f, 'stage') || 'Idea' },
      [C.ai.tasksText]: '0 of 0 done',
    };
    if (s(f, 'priority')) v[C.ai.priority] = { label: s(f, 'priority') };
    if (s(f, 'contribution')) v[C.ai.contribution] = { text: s(f, 'contribution') };
    if (s(f, 'leadId')) v[C.ai.lead] = rel([s(f, 'leadId')]);
    const team = f.getAll('teamIds').map(String).filter(Boolean);
    if (team.length || s(f, 'leadId')) v[C.ai.team] = rel([...team, s(f, 'leadId')].filter(Boolean));
    for (const [field, col] of [['start', C.ai.start], ['target', C.ai.target]] as const)
      if (isDate(s(f, field))) v[col] = { date: s(f, field) };
    if (n(f, 'amount') !== null) v[C.ai.amount] = String(n(f, 'amount'));
    const tools = s(f, 'tools').split(',').map((x) => x.trim()).filter(Boolean);
    if (tools.length) v[C.ai.tools] = { labels: tools };
    if (s(f, 'link')) v[C.ai.link] = { url: s(f, 'link'), text: 'Open' };
    if (isMock()) return SAMPLE;
    await gql(
      `mutation { create_item(board_id: ${B.ai}, group_id: "${group}", item_name: ${JSON.stringify(name)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`,
    );
    refresh('extra');
    return { ok: true, message: `Module ${mid} added.` };
  } catch (e) {
    return fail(e);
  }
}

export async function updateAiModule(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const v: Record<string, unknown> = {};
  if (s(f, 'stage')) v[C.ai.stage] = { label: s(f, 'stage') };
  if (s(f, 'priority')) v[C.ai.priority] = { label: s(f, 'priority') };
  if (f.has('target')) v[C.ai.target] = isDate(s(f, 'target')) ? { date: s(f, 'target') } : null;
  if (f.has('amount')) v[C.ai.amount] = n(f, 'amount') === null ? '' : String(n(f, 'amount'));
  try {
    if (isMock()) return SAMPLE;
    await gql(`mutation { change_multiple_column_values(board_id: ${B.ai}, item_id: ${Number(s(f, 'moduleId'))}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`);
    refresh('extra');
    return { ok: true, message: 'Saved.' };
  } catch (e) {
    return fail(e);
  }
}

export async function createAiTask(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const name = s(f, 'name');
  if (!name) return { ok: false, message: 'Name the task.' };
  try {
    const { ai } = await getExtra();
    const m = ai.find((x) => x.id === s(f, 'moduleId'));
    if (!m) return { ok: false, message: 'Module not found. Refresh the page.' };
    const next = maxNum(m.tasks.map((t) => t.taskId), /-T(\d+)$/) + 1;
    const taskId = `${m.mid || 'AI-000'}-T${String(next).padStart(2, '0')}`;
    const v: Record<string, unknown> = { [C.aiSub.taskId]: taskId, [C.aiSub.status]: { label: 'Not started' }, [C.aiSub.payment]: { label: 'Unpaid' } };
    if (s(f, 'assignee')) v[C.aiSub.assignee] = rel([s(f, 'assignee')]);
    if (isDate(s(f, 'due'))) v[C.aiSub.due] = { date: s(f, 'due') };
    if (n(f, 'amount') !== null) v[C.aiSub.amount] = String(n(f, 'amount'));
    if (isMock()) return SAMPLE;
    const d = await gql<any>(
      `mutation { create_subitem(parent_item_id: ${m.id}, item_name: ${JSON.stringify(name)}, column_values: ${cv(v)}, create_labels_if_missing: true) { id } }`,
    );
    const updated: AiModule = {
      ...m,
      tasks: [...m.tasks, { id: String(d.create_subitem.id), moduleId: m.id, name, taskId, assigneeIds: s(f, 'assignee') ? [s(f, 'assignee')] : [], status: 'Not started', due: s(f, 'due'), amount: n(f, 'amount'), payment: 'Unpaid', submittedIds: [], notes: '' }],
    };
    await gql(`mutation { ${aiRollup(updated)} }`);
    refresh('extra');
    return { ok: true, message: `Task ${taskId} added.` };
  } catch (e) {
    return fail(e);
  }
}

export async function updateAiTask(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  try {
    const { ai } = await getExtra();
    const m = ai.find((x) => x.tasks.some((t) => t.id === s(f, 'taskId')));
    const t = m?.tasks.find((x) => x.id === s(f, 'taskId'));
    if (!m || !t) return { ok: false, message: 'Task not found. Refresh the page.' };
    const v: Record<string, unknown> = {};
    const nt = { ...t };
    if (s(f, 'status')) { v[C.aiSub.status] = { label: s(f, 'status') }; nt.status = s(f, 'status'); }
    if (s(f, 'payment')) { v[C.aiSub.payment] = { label: s(f, 'payment') }; nt.payment = s(f, 'payment'); }
    if (f.has('assignee')) { v[C.aiSub.assignee] = rel(s(f, 'assignee') ? [s(f, 'assignee')] : []); nt.assigneeIds = s(f, 'assignee') ? [s(f, 'assignee')] : []; }
    if (f.has('amount')) { v[C.aiSub.amount] = n(f, 'amount') === null ? '' : String(n(f, 'amount')); nt.amount = n(f, 'amount'); }
    if (isMock()) return SAMPLE;
    const updated = { ...m, tasks: m.tasks.map((x) => (x.id === t.id ? nt : x)) };
    await batchMutations([
      `change_multiple_column_values(board_id: ${B.aiSub}, item_id: ${t.id}, column_values: ${cv(v)}, create_labels_if_missing: true) { id }`,
      aiRollup(updated),
    ]);
    refresh('extra');
    return { ok: true, message: 'Saved.' };
  } catch (e) {
    return fail(e);
  }
}
