// Dates are worked out in India time (IST), whatever time zone the server runs in.
const IST_MS = 330 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function todayIST(): string {
  return new Date(Date.now() + IST_MS).toISOString().slice(0, 10);
}
export function nowIST(): Date {
  return new Date(Date.now() + IST_MS);
}
export function monthKey(iso = todayIST()): string {
  return iso.slice(0, 7);
}
export function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function daysFrom(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
}
export function weekStart(iso = todayIST()): string {
  const d = new Date(iso + 'T00:00:00Z');
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  return addDays(iso, -dow);
}
export function fmtDate(iso?: string | null): string {
  if (!iso) return '–';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return iso;
  const thisYear = Number(todayIST().slice(0, 4));
  return `${d} ${MONTHS[m - 1]}${y !== thisYear ? ' ' + y : ''}`;
}
export function monthName(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
export function monthsBack(n: number): string[] {
  const out: string[] = [];
  const [y, m] = monthKey().split('-').map(Number);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(d.toISOString().slice(0, 7));
  }
  return out;
}
export function inr(n: number | null | undefined): string {
  const v = Math.round(n || 0);
  return '₹' + v.toLocaleString('en-IN');
}
export function pct(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}
/** lower-case letters and digits only: "A.V.S Vastra" -> "avsvastra" */
export function norm(s: string): string {
  return (s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
}
export function digits(s: string): string {
  return (s || '').replace(/\D/g, '');
}
/** last 10 digits of an Indian phone number */
export function phoneKey(s: string): string {
  const d = digits(s);
  return d.length >= 10 ? d.slice(-10) : d;
}
export function initials(name: string): string {
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
}
/** edit distance, for matching names such as Sankar / Shankar */
export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}
export function similarName(a: string, b: string): boolean {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const longer = Math.max(x.length, y.length);
  return longer >= 5 && editDistance(x, y) <= Math.max(1, Math.floor(longer / 6));
}
export function hhmm(hour?: number | null, minute?: number | null): string {
  if (hour === null || hour === undefined) return '';
  return `${String(hour).padStart(2, '0')}:${String(minute || 0).padStart(2, '0')}`;
}
export function minutesBetween(start: string, end: string): number | null {
  const a = /^(\d{1,2}):(\d{2})/.exec(start), b = /^(\d{1,2}):(\d{2})/.exec(end);
  if (!a || !b) return null;
  let m = Number(b[1]) * 60 + Number(b[2]) - (Number(a[1]) * 60 + Number(a[2]));
  if (m < 0) m += 24 * 60;
  return m;
}
