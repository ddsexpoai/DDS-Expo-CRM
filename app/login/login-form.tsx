'use client';

import { ArrowRight, KeyRound, ShieldCheck, User } from 'lucide-react';
import { useActionState, useState } from 'react';
import { Notice, Submit } from '@/components/form-bits';
import { login } from '@/lib/actions';

export default function LoginForm({ names, sample }: { names: { id: string; name: string }[]; sample: boolean }) {
  const [mode, setMode] = useState<'employee' | 'admin'>('employee');
  const [state, action] = useActionState(login, null);

  return (
    <form
      action={action}
      className="space-y-5 rounded-2xl border border-[#dce8fa] bg-white p-6 shadow-[0_12px_36px_rgba(15,37,87,0.06)] lg:border-[#e3ecf9] lg:p-7"
    >
      {/* Segmented Role Switcher */}
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#e2ecfa] bg-[#f3f7ff] p-1 text-sm">
        {([
          ['employee', 'Team member', User],
          ['admin', 'Admin', ShieldCheck],
        ] as const).map(([m, label, Icon]) => {
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all duration-150 ${
                active
                  ? 'bg-brand-600 text-white shadow-[0_2px_8px_rgba(29,78,216,0.28)]'
                  : 'text-[#4c6693] hover:text-[#0b1f44]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <input type="hidden" name="mode" value={mode} />

      <div key={mode} className="animate-fade space-y-4">
        {mode === 'employee' ? (
          <>
            <div>
              <label className="lbl" htmlFor="employee">Your name</label>
              <select id="employee" name="employee" className="inp" required defaultValue="">
                <option value="" disabled>Choose your name</option>
                {names.map((n) => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="lbl" htmlFor="pin">6-digit PIN</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c96bf]" />
                <input
                  id="pin"
                  name="pin"
                  className="inp pl-9 font-mono tracking-[0.25em]"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="••••••"
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>
          </>
        ) : (
          <div>
            <label className="lbl" htmlFor="password">Admin password</label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c96bf]" />
              <input
                id="password"
                name="password"
                type="password"
                className="inp pl-9"
                placeholder="Enter admin password"
                autoComplete="current-password"
                required
              />
            </div>
          </div>
        )}
      </div>

      <Notice state={state} />

      <Submit className="btn-primary w-full py-2.5" pendingText="Signing in…">
        <span>Sign in</span>
        <ArrowRight className="h-4 w-4" />
      </Submit>

      {sample && (
        <div className="rounded-lg border border-brand-100 bg-brand-50/70 px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#2c4a80]">
          Sample-data mode · Admin password <span className="font-mono font-semibold text-brand-800">admin</span> · Team PIN <span className="font-mono font-semibold text-brand-800">1234</span>
        </div>
      )}
    </form>
  );
}
