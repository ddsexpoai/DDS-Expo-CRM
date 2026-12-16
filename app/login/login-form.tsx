'use client';

import { useActionState, useState } from 'react';
import { Notice, Submit } from '@/components/form-bits';
import { login } from '@/lib/actions';

export default function LoginForm({ names, sample }: { names: { id: string; name: string }[]; sample: boolean }) {
  const [mode, setMode] = useState<'employee' | 'admin'>('employee');
  const [state, action] = useActionState(login, null);
  return (
    <form action={action} className="card space-y-4 p-5">
      <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 text-sm">
        {(['employee', 'admin'] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-md py-1.5 font-medium ${mode === m ? 'bg-white shadow-sm' : 'text-slate-500'}`}>
            {m === 'employee' ? 'Team member' : 'Admin'}
          </button>
        ))}
      </div>
      <input type="hidden" name="mode" value={mode} />
      {mode === 'employee' ? (
        <>
          <div>
            <label className="lbl" htmlFor="employee">Your name</label>
            <select id="employee" name="employee" className="inp" required defaultValue="">
              <option value="" disabled>Choose your name</option>
              {names.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
          </div>
          <div>
            <label className="lbl" htmlFor="pin">6-digit PIN</label>
            <input id="pin" name="pin" className="inp tracking-widest" inputMode="numeric" pattern="[0-9]*" maxLength={6} autoComplete="current-password" required />
          </div>
        </>
      ) : (
        <div>
          <label className="lbl" htmlFor="password">Admin password</label>
          <input id="password" name="password" type="password" className="inp" autoComplete="current-password" required />
        </div>
      )}
      <Notice state={state} />
      <Submit className="btn-primary w-full" pendingText="Signing in…">Sign in</Submit>
      {sample && <p className="text-center text-xs text-slate-500">Sample-data mode: admin password “admin”, any team member with PIN 1234.</p>}
    </form>
  );
}
