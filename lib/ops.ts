'use server';

// Settings actions: test the reminder email, and connect Monday's live updates (webhooks).
import { headers } from 'next/headers';
import { requireAdmin, webhookKey } from './auth';
import { B } from './config';
import { getSnapshot } from './data';
import { buildDigest, sendEmail } from './email';
import { gql, isMock } from './monday';
import type { ActionResult } from './types';

const WATCH: { board: number; subitems: boolean }[] = [
  { board: B.catalog, subitems: true },
  { board: B.clients, subitems: false },
  { board: B.projects, subitems: true },
  { board: B.worklog, subitems: false },
  { board: B.employees, subitems: false },
  { board: B.leads, subitems: false },
  { board: B.payments, subitems: false },
  { board: B.ai, subitems: true },
  { board: B.reminders, subitems: false },
];
const ITEM_EVENTS = ['create_item', 'change_column_value', 'change_name', 'item_deleted', 'item_archived', 'item_moved_to_any_group'];
const SUB_EVENTS = ['create_subitem', 'change_subitem_column_value', 'subitem_deleted'];
const PATH = '/api/monday-webhook';

export async function sendTestEmail(_prev: ActionResult | null): Promise<ActionResult> {
  await requireAdmin();
  try {
    const d = buildDigest(await getSnapshot());
    await sendEmail(`[Test] ${d.subject}`, d.html);
    return { ok: true, message: `Sent: ${d.subject}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Could not send.' };
  }
}

async function baseUrl() {
  if (process.env.APP_URL && !/localhost|127\.0\.0\.1/.test(process.env.APP_URL)) return process.env.APP_URL.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || '';
  return `https://${host}`;
}

type Hook = { id: string; event: string; board_id: string; config: string | null };

export async function listWebhooks(): Promise<Hook[]> {
  await requireAdmin();
  if (isMock()) return [];
  const q = 'query {' + WATCH.map((w, i) => `w${i}: webhooks(board_id: ${w.board}) { id event board_id config }`).join(' ') + '}';
  const d = await gql<Record<string, Hook[]>>(q);
  return Object.values(d).flat();
}

export async function connectLiveUpdates(_prev: ActionResult | null): Promise<ActionResult> {
  await requireAdmin();
  try {
    if (isMock()) return { ok: true, message: 'Sample-data mode: nothing was connected.' };
    const url = `${await baseUrl()}${PATH}?key=${webhookKey()}`;
    if (url.startsWith('https://localhost') || url.includes('127.0.0.1')) return { ok: false, message: 'Live updates need the app’s public address. Connect them from the deployed app, not from localhost.' };
    const existing = await listWebhooks();
    const have = new Set(existing.map((h) => `${h.board_id}:${h.event}`));
    const todo: string[] = [];
    for (const w of WATCH)
      for (const ev of [...ITEM_EVENTS, ...(w.subitems ? SUB_EVENTS : [])])
        if (!have.has(`${w.board}:${ev}`)) todo.push(`create_webhook(board_id: ${w.board}, url: ${JSON.stringify(url)}, event: ${ev}) { id }`);
    if (!todo.length) return { ok: true, message: 'Live updates are already connected for every board.' };
    for (let i = 0; i < todo.length; i += 8) await gql('mutation {' + todo.slice(i, i + 8).map((t, j) => `h${i + j}: ${t}`).join(' ') + '}');
    return { ok: true, message: `Connected ${todo.length} live updates. Changes made in Monday now show in the app within seconds.` };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Could not connect.';
    return { ok: false, message: `Monday refused: ${msg}` };
  }
}

export async function disconnectLiveUpdates(_prev: ActionResult | null): Promise<ActionResult> {
  await requireAdmin();
  try {
    if (isMock()) return { ok: true, message: 'Sample-data mode: nothing to disconnect.' };
    const all = await listWebhooks();
    const events = new Set([...ITEM_EVENTS, ...SUB_EVENTS]);
    // our hooks carry our address in their config; if Monday doesn't show configs, fall back to our event types on these boards
    const withUrl = all.filter((h) => (h.config || '').includes(PATH));
    const ours = withUrl.length ? withUrl : all.filter((h) => !h.config && events.has(h.event));
    for (let i = 0; i < ours.length; i += 10)
      await gql('mutation {' + ours.slice(i, i + 10).map((h, j) => `d${i + j}: delete_webhook(id: ${h.id}) { id }`).join(' ') + '}');
    return { ok: true, message: `Removed ${ours.length} live updates. The app refreshes from Monday every 10 minutes instead.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Could not disconnect.' };
  }
}
