import 'server-only';
import crypto from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCore } from './data';
import { isMock } from './monday';
import type { Employee } from './types';

const COOKIE = 'dds_session';

export type Session = { role: 'admin' } | { role: 'employee'; eid: string; name: string; pv: string };

function secret(): string {
  const s = process.env.AUTH_SECRET || (isMock() ? 'sample-data-mode-secret-not-for-real-use' : '');
  if (s.length < 32) throw new Error('AUTH_SECRET is missing or shorter than 32 characters in the Vercel settings.');
  return s;
}
const key = () => new TextEncoder().encode(secret());

/** Scrambled PIN stored in Monday: an HMAC keyed by AUTH_SECRET, so it can't be reversed without the secret. */
export function pinHash(employeeId: string, pin: string): string {
  return 'v1:' + crypto.createHmac('sha256', secret()).update(`${employeeId}:${pin}`).digest('hex');
}
const pinVersion = (hash: string) => hash.slice(3, 15);

/** Secret part of the live-update address given to Monday, so nobody else can trigger refreshes. */
export function webhookKey(): string {
  return crypto.createHmac('sha256', secret()).update('monday-webhook').digest('hex').slice(0, 32);
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

async function cookieFlags() {
  const h = await headers();
  const isHttps = h.get('x-forwarded-proto') === 'https' || process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: (isHttps ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
  };
}

export async function startSession(s: Session) {
  const jwt = await new SignJWT(s as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(key());
  (await cookies()).set(COOKIE, jwt, {
    ...(await cookieFlags()),
    maxAge: 30 * 86400,
  });
}

export async function endSession() {
  (await cookies()).set(COOKIE, '', {
    ...(await cookieFlags()),
    maxAge: 0,
  });
}

export async function getSession(): Promise<Session | null> {
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return null;
  try {
    const { payload } = await jwtVerify(c, key());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export function employeeSession(e: Employee): Session {
  return { role: 'employee', eid: e.id, name: e.name, pv: pinVersion(e.pinHash) };
}

export async function requireAdmin() {
  const s = await getSession();
  if (!s || s.role !== 'admin') redirect('/login');
  return s;
}

/**
 * The signed-in team member. The admin may act for a chosen employee (?as=<id>).
 * A PIN reset in Monday ends that person's old sessions.
 */
export async function requireMember(asId?: string): Promise<{ employee: Employee | null; isAdmin: boolean; employees: Employee[] }> {
  const s = await getSession();
  if (!s) redirect('/login');
  const { employees } = await getCore();
  if (s.role === 'admin') return { employee: employees.find((e) => e.id === asId) || null, isAdmin: true, employees };
  const e = employees.find((x) => x.id === s.eid);
  const pinOk = isMock() ? true : !!e?.pinHash && pinVersion(e.pinHash) === s.pv;
  if (!e || !pinOk || e.status === 'Inactive') redirect('/login?expired=1');
  return { employee: e, isAdmin: false, employees };
}
