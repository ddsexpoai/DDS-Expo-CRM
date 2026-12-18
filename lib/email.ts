import 'server-only';
import { dueItems, type Due } from './reminders';
import type { Snapshot } from './types';
import { daysFrom, fmtDate } from './util';

/** Settings for the reminder email, read from the Vercel environment. */
export function emailSettings() {
  return {
    to: (process.env.ADMIN_EMAIL || '').split(',').map((x) => x.trim()).filter(Boolean),
    key: process.env.RESEND_API_KEY || '',
    from: process.env.EMAIL_FROM || 'DDS Expo reminders <onboarding@resend.dev>',
    appUrl: (process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')).replace(/\/$/, ''),
  };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function section(title: string, items: Due[], base: string, color: string, limit = 25) {
  if (!items.length) return '';
  const rows = items
    .slice(0, limit)
    .map((d) => {
      const late = daysFrom(d.due, new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10));
      const when = late > 0 ? `${late} day${late > 1 ? 's' : ''} late` : fmtDate(d.due);
      return `<tr><td style="padding:6px 8px;border-bottom:1px solid #eef0f4;font-size:13px;color:#64748b;white-space:nowrap">${esc(d.kind)}</td>
<td style="padding:6px 8px;border-bottom:1px solid #eef0f4;font-size:14px"><a href="${base}${d.href}" style="color:#1e293b;text-decoration:none;font-weight:600">${esc(d.title)}</a><div style="font-size:12px;color:#64748b">${esc(d.sub)}</div></td>
<td style="padding:6px 8px;border-bottom:1px solid #eef0f4;font-size:13px;color:${color};white-space:nowrap">${esc(when)}</td></tr>`;
    })
    .join('');
  const more = items.length > limit ? `<p style="font-size:12px;color:#64748b">…and ${items.length - limit} more in the app.</p>` : '';
  return `<h3 style="margin:22px 0 6px;font-size:15px;color:${color}">${esc(title)} (${items.length})</h3><table style="width:100%;border-collapse:collapse">${rows}</table>${more}`;
}

export function buildDigest(s: Snapshot) {
  const r = dueItems(s);
  const { appUrl } = emailSettings();
  const total = r.overdue.length + r.dueToday.length;
  const subject =
    total || r.tomorrow.length
      ? `DDS reminders: ${r.overdue.length} overdue, ${r.dueToday.length} due today, ${r.tomorrow.length} tomorrow`
      : 'DDS reminders: nothing due today';
  const html = `<div style="font-family:Segoe UI,Roboto,Arial,sans-serif;max-width:680px;margin:auto;color:#1e293b">
<h2 style="font-size:18px;margin:0 0 4px">Good morning. Here is what needs attention today (${esc(fmtDate(r.today))}).</h2>
<p style="font-size:14px;color:#475569;margin:0 0 8px">${r.waiting} work submissions are waiting for your approval${r.oldestWaitingDays ? `; the oldest is ${r.oldestWaitingDays} days old` : ''}.</p>
${section('Overdue', r.overdue, appUrl, '#dc2626')}
${section('Due today', r.dueToday, appUrl, '#d97706')}
${section('Due tomorrow', r.tomorrow, appUrl, '#2563eb')}
${section('Later this week', r.thisWeek, appUrl, '#475569', 15)}
${appUrl ? `<p style="margin-top:24px"><a href="${appUrl}/admin" style="background:#4f46e5;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-size:14px">Open the dashboard</a></p>` : ''}
<p style="font-size:11px;color:#94a3b8;margin-top:24px">Sent by the DDS Expo work hub from the DDS CRM in monday.com.</p></div>`;
  return { subject, html, counts: { overdue: r.overdue.length, today: r.dueToday.length, tomorrow: r.tomorrow.length, week: r.thisWeek.length, waiting: r.waiting } };
}

export async function sendEmail(subject: string, html: string) {
  const { to, key, from } = emailSettings();
  if (!to.length) throw new Error('ADMIN_EMAIL is not set in the Vercel settings.');
  if (!key) throw new Error('RESEND_API_KEY is not set in the Vercel settings.');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, html }),
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`The email service refused: ${body.slice(0, 200)}`);
  }
}
