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
      <div className="grid grid-cols-[120px_1fr] gap-2">
        <input className="inp font-mono" name="pay" inputMode="decimal" placeholder={salary ? '₹ (salary)' : '₹ pay'} aria-label="Pay in rupees" />
        <input className="inp" name="comment" placeholder="Comment (needed to send back)" aria-label="Comment" />
      </div>
      <div className="flex gap-2">
        <Submit className="btn-ok" name="decision" value="approve" pendingText="…">Approve</Submit>
        <Submit className="btn-danger" name="decision" value="rework" pendingText="…">Send back</Submit>
      </div>
      <Notice state={state} />
    </KeepForm>
  );
}
