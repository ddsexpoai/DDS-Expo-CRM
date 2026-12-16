import { AlertCircle, CheckCircle2, FolderKanban, Wallet } from 'lucide-react';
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
    names = activeEmployees(employees)
      .map((e) => ({ id: e.id, name: e.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch (e) {
    problem = e instanceof Error ? e.message : 'Could not reach Monday.';
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.15fr_1fr]">
      {/* Left Cobalt Architectural Showcase */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#091d4a] via-[#12398e] to-[#1d56d8] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        {/* Subtle geometric blueprint grid & floating cobalt light planes */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="dds-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="white" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dds-grid)" />
        </svg>
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none absolute -bottom-32 -left-20 h-[28rem] w-[28rem] rounded-full bg-brand-400/20 blur-3xl"
          style={{ animationDelay: '2.5s' }}
        />

        {/* Brand mark */}
        <div className="animate-enter relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white font-display text-sm font-bold text-brand-700 shadow-sm">
            DE
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-white">DDS Expo CRM</span>
        </div>

        {/* Center editorial overview */}
        <div className="animate-enter stagger-2 relative z-10 max-w-lg">
          <h1 className="font-display text-4xl font-bold leading-[1.15] tracking-tight text-white text-balance xl:text-[42px]">
            Projects, delivery, and accounts in one clear hub.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-blue-100/85">
            Track active client projects, submit completed deliverables, review team work, and keep payouts synced with monday.com.
          </p>

          <dl className="mt-10 space-y-5 border-t border-white/15 pt-8">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-blue-100">
                <FolderKanban className="h-4 w-4" />
              </div>
              <div>
                <dt className="font-display text-sm font-semibold text-white">Live project visibility</dt>
                <dd className="mt-0.5 text-sm text-blue-100/75">Every deliverable, deadline, and assignee organized by client and category.</dd>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-blue-100">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <dt className="font-display text-sm font-semibold text-white">Fast work verification</dt>
                <dd className="mt-0.5 text-sm text-blue-100/75">Review team submissions, approve pay, or request revisions in one step.</dd>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-blue-100">
                <Wallet className="h-4 w-4" />
              </div>
              <div>
                <dt className="font-display text-sm font-semibold text-white">Clear accounts ledger</dt>
                <dd className="mt-0.5 text-sm text-blue-100/75">Record incoming client payments, team payouts, and monthly expenses cleanly.</dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Quiet footer */}
        <p className="animate-enter stagger-3 relative z-10 text-xs text-blue-200/70">
          DDS Expo · Internal Operations Workspace
        </p>
      </section>

      {/* Right Crisp White Sign-In Workspace */}
      <section className="flex flex-col justify-center bg-[#f8fbff] px-5 py-10 sm:px-10 lg:bg-white lg:px-16">
        <div className="animate-enter mx-auto w-full max-w-[400px]">
          {/* Mobile brand header */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 font-display text-sm font-bold text-white shadow-[0_4px_12px_rgba(29,78,216,0.28)]">
              DE
            </div>
            <div>
              <div className="font-display text-base font-bold text-[#0b1f44]">DDS Expo CRM</div>
              <div className="text-xs text-[#54709e]">Work hub</div>
            </div>
          </div>

          <div className="mb-7">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0b1f44]">Welcome back</h2>
            <p className="mt-1.5 text-sm text-[#54709e]">Sign in to submit work or manage projects.</p>
          </div>

          {sp.expired && (
            <div className="animate-enter mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>Your PIN was changed. Sign in again.</span>
            </div>
          )}

          {problem && (
            <div className="animate-enter mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{problem}</span>
            </div>
          )}

          <LoginForm names={names} sample={isMock()} />
        </div>
      </section>
    </main>
  );
}
