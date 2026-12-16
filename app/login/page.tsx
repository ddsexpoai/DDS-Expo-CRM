import { getCore } from '@/lib/data';
import { activeEmployees } from '@/lib/metrics';
import { isMock } from '@/lib/monday';
import LoginForm from './login-form';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const sp = await searchParams;
  let names: { id: string; name: string }[] = [];
  let problem = '';
  try {
    const { employees } = await getCore();
    names = activeEmployees(employees).map((e) => ({ id: e.id, name: e.name })).sort((a, b) => a.name.localeCompare(b.name));
  } catch (e) {
    problem = e instanceof Error ? e.message : 'Could not reach Monday.';
  }
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white">D</div>
          <h1 className="text-lg font-semibold">DDS Expo work hub</h1>
          <p className="text-sm text-slate-500">Sign in to submit work or manage projects</p>
        </div>
        {sp.expired && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Your PIN was changed. Sign in again.</p>}
        {problem && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{problem}</p>}
        <LoginForm names={names} sample={isMock()} />
      </div>
    </main>
  );
}
