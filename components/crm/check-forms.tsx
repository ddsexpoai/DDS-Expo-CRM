'use client';

import { useActionState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { fillDueDates, reviewMany } from '@/lib/crud';

export function ReviewManyForm({ children }: { children: React.ReactNode }) {
  const [state, action] = useActionState(reviewMany, null);
  return (
    <KeepForm action={action}>
      <div className="flex flex-wrap items-end gap-2 border-b border-[#edf3fc] px-4 py-3">
        <div>
          <label className="lbl">Price for each ticked entry (₹, optional)</label>
          <input className="inp w-40 font-mono" name="price" inputMode="decimal" placeholder="leave empty" />
        </div>
        <Submit className="btn-ok" name="decision" value="approve" pendingText="Saving…">Approve ticked</Submit>
        <Submit className="btn-danger" name="decision" value="cancel" pendingText="Saving…">Cancel ticked</Submit>
        <button type="button" className="text-xs link" onClick={(e) => e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[name=ids]').forEach((c) => (c.checked = !c.checked))}>Tick / untick all</button>
      </div>
      <div className="px-4 pt-2"><Notice state={state} /></div>
      {children}
    </KeepForm>
  );
}

export function FillDatesForm({ ids, count }: { ids: string[]; count: number }) {
  const [state, action] = useActionState(fillDueDates, null);
  return (
    <KeepForm action={action} className="flex flex-wrap items-center gap-2">
      {ids.map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
      <Submit className="btn-primary px-3 py-1.5 text-xs" pendingText="Saving…">Fill {count} due dates from start date + Day no.</Submit>
      <Notice state={state} />
    </KeepForm>
  );
}
