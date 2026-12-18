'use client';

import { useActionState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { reviewWork } from '@/lib/actions';

export function ReviewForm({ rowId, salary }: { rowId: string; salary: boolean }) {
  const [state, action] = useActionState(reviewWork, null);
  if (state?.ok) return <Notice state={state} />;
  return (
    <KeepForm action={action} className="space-y-2">
      <input type="hidden" name="rowId" value={rowId} />
      <div className="grid grid-cols-[140px_1fr] gap-2">
        <div>
          <label className="lbl" htmlFor={`pay-${rowId}`}>Price for this work (₹)</label>
          <input id={`pay-${rowId}`} className="inp font-mono" name="pay" inputMode="decimal" placeholder={salary ? '0 if salary only' : 'e.g. 300'} />
        </div>
        <div>
          <label className="lbl" htmlFor={`c-${rowId}`}>Comment (needed to send back)</label>
          <input id={`c-${rowId}`} className="inp" name="comment" placeholder="What to change, or a note" />
        </div>
      </div>
      <div className="flex gap-2">
        <Submit className="btn-ok" name="decision" value="approve" pendingText="…">Approve</Submit>
        <Submit className="btn-danger" name="decision" value="rework" pendingText="…">Send back</Submit>
      </div>
      <Notice state={state} />
    </KeepForm>
  );
}
