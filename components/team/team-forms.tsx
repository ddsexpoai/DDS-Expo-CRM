'use client';

import { useActionState, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { setPin, updateEmployee } from '@/lib/actions';
import { L } from '@/lib/config';

export function PinForm({ id, hasPin }: { id: string; hasPin: boolean }) {
  const [state, action] = useActionState(setPin, null);
  const [pin, setPinValue] = useState('');
  return (
    <KeepForm action={action} className="space-y-1">
      <input type="hidden" name="employeeId" value={id} />
      <div className="flex gap-1.5">
        <input className="inp w-28 font-mono tracking-widest" name="pin" value={pin} onChange={(e) => setPinValue(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder={hasPin ? 'new PIN' : '6 digits'} aria-label="PIN" />
        <button type="button" className="btn-ghost px-2.5 text-xs" onClick={() => setPinValue(String(Math.floor(100000 + Math.random() * 900000)))}>Make one</button>
        <Submit className="btn-primary px-2.5 text-xs" pendingText="…">{hasPin ? 'Reset' : 'Set'}</Submit>
      </div>
      {state?.ok && pin ? <p className="text-xs text-emerald-700">Saved. Send them PIN <b>{pin}</b>.</p> : <Notice state={state} />}
    </KeepForm>
  );
}

export function EmployeeForm({ id, limit, type, status }: { id: string; limit: number | null; type: string; status: string }) {
  const [state, action] = useActionState(updateEmployee, null);
  return (
    <KeepForm action={action} className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="employeeId" value={id} />
      <input className="inp w-20" name="dailyLimit" defaultValue={limit ?? ''} inputMode="numeric" aria-label="Daily work limit" placeholder="limit" />
      <select className="inp w-28" name="type" defaultValue={type} aria-label="Type">
        <option value="">Type</option>
        {L.employeeType.map((t) => <option key={t}>{t}</option>)}
      </select>
      <select className="inp w-24" name="status" defaultValue={status || 'Active'} aria-label="Status">
        <option>Active</option><option>Inactive</option>
      </select>
      <Submit className="btn-ghost px-2 text-xs" pendingText="…">Save</Submit>
      {state?.message && <span className={`text-xs ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.message}</span>}
    </KeepForm>
  );
}
