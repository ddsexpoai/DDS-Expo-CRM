'use client';

import { useActionState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { bulkSet } from '@/lib/crud';

/** Wraps a table of rows with checkboxes (name="ids") and applies one change to the ticked rows. */
export function BulkForm({ board, ops, children }: { board: string; ops: { value: string; label: string }[]; children: React.ReactNode }) {
  const [state, action] = useActionState(bulkSet, null);
  return (
    <KeepForm
      action={(fd) => {
        const [k, ...v] = String(fd.get('op') || '').split(':');
        fd.set('key', k);
        fd.set('value', v.join(':'));
        action(fd);
      }}
    >
      <input type="hidden" name="board" value={board} />
      <div className="flex flex-wrap items-center gap-2 border-b border-[#edf3fc] px-3 py-2">
        <span className="text-xs text-[#5d77a3]">With ticked rows:</span>
        <select name="op" className="inp w-auto" defaultValue={ops[0]?.value}>
          {ops.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <Submit className="btn-ghost px-2.5 py-1 text-xs" pendingText="Saving…">Apply</Submit>
        <button type="button" className="text-xs link" onClick={(e) => e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[name=ids]').forEach((c) => (c.checked = !c.checked))}>
          Tick / untick all
        </button>
        <Notice state={state} />
      </div>
      {children}
    </KeepForm>
  );
}

/** One-click change of one field on one item, such as marking a reminder Done. */
export function QuickSet({ board, id, field, value, label, className = 'btn-ghost px-2.5 py-1 text-xs' }: { board: string; id: string; field: string; value: string; label: string; className?: string }) {
  const [state, action] = useActionState(bulkSet, null);
  if (state?.ok) return <span className="text-xs font-medium text-emerald-700">Done</span>;
  return (
    <KeepForm action={action} className="inline-flex items-center gap-1.5">
      <input type="hidden" name="board" value={board} />
      <input type="hidden" name="ids" value={id} />
      <input type="hidden" name="key" value={field} />
      <input type="hidden" name="value" value={value} />
      <Submit className={className} pendingText="…">{label}</Submit>
      {state && !state.ok && <span className="text-xs text-red-600">{state.message}</span>}
    </KeepForm>
  );
}
