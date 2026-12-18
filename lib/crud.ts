'use server';

// Editing any CRM board from the app: save fields, add, move, archive, bulk changes.
import { revalidateTag } from 'next/cache';
import { requireAdmin } from './auth';
import { B, C, CATEGORIES, EMPLOYEE_GROUPS, LEADS_UNASSIGNED, REMINDER_GROUP } from './config';
import { getCore, getExtra, getProjects, getWork } from './data';
import { BOARD_ID, BOARD_TAG, FIELDS, type BoardKey } from './fields';
import { MondayError, batchMutations, cv, gql, isMock } from './monday';
import type { ActionResult } from './types';
import { similarName, todayIST } from './util';
import { hourValue, isDate, maxNum, phoneValue, rel } from './values';

const SAMPLE: ActionResult = { ok: true, message: 'Sample-data mode: nothing was saved to Monday.' };
const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
function fail(e: unknown): ActionResult {
  return { ok: false, message: e instanceof MondayError || e instanceof Error ? e.message : 'Something went wrong. Try again.' };
}
const isBoard = (b: string): b is BoardKey => b in FIELDS;

/** Build monday column values from the fields of one board that the form sent (listed in __f). */
function buildValues(board: BoardKey, f: FormData): { values: Record<string, unknown>; name?: string; error?: string } {
  const keys = new Set(f.getAll('__f').map(String));
  const values: Record<string, unknown> = {};
  let name: string | undefined;
  for (const fld of FIELDS[board]) {
    if (!keys.has(fld.key)) continue;
    const raw = String(f.get(fld.key) ?? '').trim();
    switch (fld.type) {
      case 'name':
        if (!raw) return { values, error: `${fld.label} can't be empty.` };
        name = raw;
        values.name = raw;
        break;
      case 'text':
        values[fld.col] = raw;
        break;
      case 'long':
        values[fld.col] = { text: raw };
        break;
      case 'date':
        if (raw && !isDate(raw)) return { values, error: `${fld.label}: enter a valid date.` };
        values[fld.col] = raw ? { date: raw } : null;
        break;
      case 'hour':
        if (raw && !hourValue(raw)) return { values, error: `${fld.label}: enter a time like 10:30.` };
        values[fld.col] = hourValue(raw);
        break;
      case 'status':
        // Monday can't truly blank a status (it falls back to the column's default label), so an empty choice leaves it as it is
        if (raw) values[fld.col] = { label: raw };
        break;
      case 'number': {
        const v = raw.replace(/[,₹\s]/g, '');
        if (v && !Number.isFinite(Number(v))) return { values, error: `${fld.label}: enter a number.` };
        values[fld.col] = v ? String(Number(v)) : '';
        break;
      }
      case 'link':
        if (raw && !/^https?:\/\//i.test(raw)) return { values, error: `${fld.label}: the link must start with https://` };
        values[fld.col] = raw ? { url: raw, text: fld.label.split(' (')[0] } : null;
        break;
      case 'phone':
        if (raw && raw.replace(/\D/g, '').length < 10) return { values, error: `${fld.label}: enter a 10-digit number.` };
        values[fld.col] = phoneValue(raw);
        break;
      case 'email':
        if (raw && !/^\S+@\S+\.\S+$/.test(raw)) return { values, error: `${fld.label}: enter a valid email.` };
        values[fld.col] = raw ? { email: raw, text: raw } : null;
        break;
      case 'dropdown': {
        const labels = raw.split(',').map((x) => x.trim()).filter(Boolean);
        values[fld.col] = labels.length ? { labels } : null;
        break;
      }
      case 'relation':
        values[fld.col] = rel(f.getAll(fld.key).map(String).filter(Boolean));
        break;
    }
  }
  return { values, name };
}

/** Save the edited fields of one item (or subitem) back to Monday. */
export async function saveItem(board: string, itemId: string, _prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (!isBoard(board)) return { ok: false, message: 'Unknown board.' };
  const { values, error } = buildValues(board, f);
  if (error) return { ok: false, message: error };
  if (!Object.keys(values).length) return { ok: true, message: 'Nothing to save.' };
  try {
    if (isMock()) return SAMPLE;
    await gql(
      `mutation { change_multiple_column_values(board_id: ${BOARD_ID[board]}, item_id: ${Number(itemId)}, column_values: ${cv(values)}, create_labels_if_missing: true) { id } }`,
    );
    revalidateTag(BOARD_TAG[board]);
    if (board === 'projects' || board === 'deliverables') revalidateTag('core');
    return { ok: true, message: 'Saved to Monday.' };
  } catch (e) {
    return fail(e);
  }
}

/** Add an item to a board group, or a subitem under parentId. */
async function create(board: BoardKey, f: FormData, where: { group?: string; parent?: string }, extra: Record<string, unknown> = {}) {
  const { values, name, error } = buildValues(board, f);
  if (error) throw new MondayError(error);
  if (!name) throw new MondayError('Enter a name.');
  delete values.name;
  const all = { ...values, ...extra };
  if (where.parent) {
    const d = await gql<any>(
      `mutation { create_subitem(parent_item_id: ${Number(where.parent)}, item_name: ${JSON.stringify(name)}, column_values: ${cv(all)}, create_labels_if_missing: true) { id } }`,
    );
    return String(d.create_subitem.id);
  }
  const d = await gql<any>(
    `mutation { create_item(board_id: ${BOARD_ID[board]}, group_id: ${JSON.stringify(where.group || 'topics')}, item_name: ${JSON.stringify(name)}, column_values: ${cv(all)}, create_labels_if_missing: true) { id } }`,
  );
  return String(d.create_item.id);
}

export async function moveItem(board: string, itemId: string, _prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (!isBoard(board)) return { ok: false, message: 'Unknown board.' };
  const group = s(f, 'group');
  try {
    if (isMock()) return SAMPLE;
    await gql(`mutation { move_item_to_group(item_id: ${Number(itemId)}, group_id: ${JSON.stringify(group)}) { id } }`);
    revalidateTag(BOARD_TAG[board]);
    return { ok: true, message: 'Moved.' };
  } catch (e) {
    return fail(e);
  }
}

/** Archive (monday keeps archived items for 30 days, so they can be restored). */
export async function archiveItem(board: string, itemId: string, _prev: ActionResult | null): Promise<ActionResult> {
  await requireAdmin();
  if (!isBoard(board)) return { ok: false, message: 'Unknown board.' };
  try {
    if (isMock()) return SAMPLE;
    await gql(`mutation { archive_item(item_id: ${Number(itemId)}) { id } }`);
    revalidateTag(BOARD_TAG[board]);
    if (board === 'projects') revalidateTag('core');
    return { ok: true, message: 'Archived. It can be restored from the board’s archive in Monday for 30 days.' };
  } catch (e) {
    return fail(e);
  }
}

/** Set one field to one value on many items at once. */
export async function bulkSet(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const board = s(f, 'board');
  if (!isBoard(board)) return { ok: false, message: 'Unknown board.' };
  const ids = f.getAll('ids').map(String).filter(Boolean);
  if (!ids.length) return { ok: false, message: 'Tick at least one row.' };
  const fd = new FormData();
  fd.append('__f', s(f, 'key'));
  fd.append(s(f, 'key'), s(f, 'value'));
  const { values, error } = buildValues(board, fd);
  if (error) return { ok: false, message: error };
  try {
    if (isMock()) return SAMPLE;
    await batchMutations(ids.map((id) => `change_multiple_column_values(board_id: ${BOARD_ID[board]}, item_id: ${Number(id)}, column_values: ${cv(values)}, create_labels_if_missing: true) { id }`));
    revalidateTag(BOARD_TAG[board]);
    return { ok: true, message: `Updated ${ids.length} rows.` };
  } catch (e) {
    return fail(e);
  }
}

// ---------- adding things

export async function addDeliverable(projectId: string, _prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  try {
    const p = (await getProjects()).find((x) => x.id === projectId);
    if (!p) return { ok: false, message: 'Project not found. Refresh the page.' };
    const next = maxNum(p.deliverables.map((d) => d.taskId), /-T(\d+)$/) + 1;
    const taskId = `${p.pid || 'TASK'}-T${String(next).padStart(2, '0')}`;
    if (isMock()) return SAMPLE;
    await create('deliverables', f, { parent: projectId }, { [C.sub.taskId]: taskId, [C.sub.status]: { label: 'Not started' } });
    revalidateTag('projects');
    return { ok: true, message: `Added ${taskId}.` };
  } catch (e) {
    return fail(e);
  }
}

export async function changeCategory(projectId: string, _prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const cat = CATEGORIES.find((c) => c.productId === s(f, 'productId'));
  if (!cat) return { ok: false, message: 'Choose a category.' };
  try {
    if (isMock()) return SAMPLE;
    await batchMutations([
      `move_item_to_group(item_id: ${Number(projectId)}, group_id: "${cat.group}") { id }`,
      `change_multiple_column_values(board_id: ${B.projects}, item_id: ${Number(projectId)}, column_values: ${cv({ [C.projects.product]: rel([cat.productId]) })}) { id }`,
    ]);
    revalidateTag('projects');
    return { ok: true, message: `Moved to ${cat.name}. Its deliverables stay as they are.` };
  } catch (e) {
    return fail(e);
  }
}

export async function addCatalogItem(productId: string, _prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (!s(f, 'code')) return { ok: false, message: 'Enter a task code such as T22.' };
  try {
    if (isMock()) return SAMPLE;
    await create('catalogItems', f, { parent: productId });
    revalidateTag('core');
    return { ok: true, message: 'Added. New projects in this category will include it.' };
  } catch (e) {
    return fail(e);
  }
}

export async function addEmployee(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const group = s(f, 'group');
  if (!(group in EMPLOYEE_GROUPS)) return { ok: false, message: 'Choose the team.' };
  try {
    const { employees } = await getCore();
    if (employees.some((e) => similarName(e.name, s(f, 'name')))) return { ok: false, message: 'Someone with this name is already on the team.' };
    const eid = `DDS-E-${String(maxNum(employees.map((e) => e.eid), /(\d+)\s*$/) + 1).padStart(3, '0')}`;
    if (isMock()) return SAMPLE;
    await create('employees', f, { group }, { [C.emp.eid]: eid, ...(s(f, 'status') ? {} : { [C.emp.status]: { label: 'Active' } }) });
    revalidateTag('core');
    return { ok: true, message: `Added as ${eid}. Set their PIN to let them sign in.` };
  } catch (e) {
    return fail(e);
  }
}

export async function addLead(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  try {
    const [{ clients }, extra] = await Promise.all([getCore(), getExtra()]);
    const client = clients.find((c) => c.id === s(f, 'clientId'));
    let group = LEADS_UNASSIGNED;
    if (isMock()) return SAMPLE;
    if (client) {
      const g = extra.leadGroups.find((x) => similarName(x.title.split(' · ')[0], client.name));
      if (g) group = g.id;
      else {
        const d = await gql<any>(`mutation { create_group(board_id: ${B.leads}, group_name: ${JSON.stringify(`${client.name} · leads`)}) { id } }`);
        group = String(d.create_group.id);
      }
    }
    const extraValues: Record<string, unknown> = { [C.leads.status]: { label: s(f, 'status') || 'New' }, [C.leads.handledBy]: { label: 'DDS team' } };
    if (!s(f, 'date')) extraValues[C.leads.date] = { date: todayIST() };
    if (client) extraValues[C.leads.client] = rel([client.id]);
    await create('leads', f, { group }, extraValues);
    revalidateTag('extra');
    return { ok: true, message: 'Lead added.' };
  } catch (e) {
    return fail(e);
  }
}

export async function addReminder(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  try {
    if (isMock()) return SAMPLE;
    await create('reminders', f, { group: REMINDER_GROUP }, s(f, 'status') ? {} : { [C.reminders.status]: { label: 'Open' } });
    revalidateTag('extra');
    return { ok: true, message: 'Reminder added.' };
  } catch (e) {
    return fail(e);
  }
}

// ---------- clean-up helpers

/** Give deliverables without a due date one, from the project start date + their Day no. */
export async function fillDueDates(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const ids = new Set(f.getAll('ids').map(String));
  try {
    const projects = (await getProjects()).filter((p) => ids.has(p.id) && p.start);
    const parts: string[] = [];
    for (const p of projects)
      for (const d of p.deliverables)
        if (!d.due && d.dayNo !== null && !['Approved', 'Cancelled'].includes(d.status)) {
          const due = new Date(p.start + 'T00:00:00Z');
          due.setUTCDate(due.getUTCDate() + d.dayNo);
          parts.push(`change_multiple_column_values(board_id: ${B.projectSub}, item_id: ${d.id}, column_values: ${cv({ [C.sub.due]: { date: due.toISOString().slice(0, 10) } })}) { id }`);
        }
    if (!parts.length) return { ok: true, message: 'No deliverable had a Day no. to work from. Set due dates on the project pages.' };
    if (isMock()) return SAMPLE;
    await batchMutations(parts);
    revalidateTag('projects');
    return { ok: true, message: `Set ${parts.length} due dates.` };
  } catch (e) {
    return fail(e);
  }
}

/** Approve or cancel many old submissions at once (the deliverables follow). */
export async function reviewMany(_prev: ActionResult | null, f: FormData): Promise<ActionResult> {
  await requireAdmin();
  const ids = new Set(f.getAll('ids').map(String));
  const decision = s(f, 'decision');
  const priceRaw = s(f, 'price').replace(/[,₹\s]/g, '');
  const price = priceRaw ? Number(priceRaw) : null;
  if (!ids.size) return { ok: false, message: 'Tick at least one row.' };
  if (price !== null && !Number.isFinite(price)) return { ok: false, message: 'Enter the price as a number.' };
  try {
    const [work, projects, core] = await Promise.all([getWork(), getProjects(), getCore()]);
    const subs = new Set(projects.flatMap((p) => p.deliverables.map((d) => d.id)));
    const parts: string[] = [];
    for (const r of work.rows.filter((x) => ids.has(x.id))) {
      const label = decision === 'approve' ? 'Approved' : 'Cancelled';
      const v: Record<string, unknown> = { [C.wl.status]: { label } };
      if (decision === 'approve') {
        const emp = core.employees.find((e) => r.employeeIds.includes(e.id));
        if (price !== null) v[C.wl.pay] = String(price);
        v[C.wl.payout] = { label: (price || r.pay || 0) > 0 ? 'Unpaid' : /salary/i.test(emp?.payModel || '') ? 'No pay (salary)' : 'Unpaid' };
      }
      parts.push(`change_multiple_column_values(board_id: ${B.worklog}, item_id: ${r.id}, column_values: ${cv(v)}, create_labels_if_missing: true) { id }`);
      const sub = r.deliverableIds.find((x) => subs.has(x));
      if (sub && decision === 'approve') parts.push(`change_multiple_column_values(board_id: ${B.projectSub}, item_id: ${sub}, column_values: ${cv({ [C.sub.status]: { label: 'Approved' } })}) { id }`);
    }
    if (isMock()) return SAMPLE;
    await batchMutations(parts);
    revalidateTag('work');
    revalidateTag('projects');
    return { ok: true, message: `${decision === 'approve' ? 'Approved' : 'Cancelled'} ${ids.size} entries.` };
  } catch (e) {
    return fail(e);
  }
}

/** File links for work entries (monday's links last about an hour, so they are fetched when needed). */
export async function fileLinks(itemIds: string[]): Promise<Record<string, { name: string; url: string; ext: string }[]>> {
  await requireAdmin();
  const ids = itemIds.map(Number).filter(Boolean).slice(0, 100);
  if (!ids.length || isMock()) return {};
  try {
    const d = await gql<any>(`query { items(ids: [${ids.join(',')}]) { id assets { name public_url file_extension } } }`);
    return Object.fromEntries(
      d.items.map((it: any) => [String(it.id), (it.assets || []).map((a: any) => ({ name: a.name, url: a.public_url, ext: String(a.file_extension || '').replace('.', '').toLowerCase() }))]),
    );
  } catch {
    return {};
  }
}
