'use client';

import { useActionState, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { Badge } from '@/components/ui';
import { updateDeliverable } from '@/lib/actions';
import Link from 'next/link';
import { ArchiveButton } from '@/components/crm/editor';
import { L } from '@/lib/config';

type D = { id: string; name: string; taskId: string; workType: string; status: string; due: string; assignee: string; late: boolean };

export function DeliverableRow({ d, projectId, employees }: { d: D; projectId: string; employees: { id: string; name: string }[] }) {
  const [state, action] = useActionState(updateDeliverable, null);
  const [dirty, setDirty] = useState(false);
  return (
    <tr className={d.late ? 'bg-red-50/40' : ''}>
      <td className="max-w-xs">
        <div className="truncate font-medium">{d.name}</div>
        <div className="text-xs text-[#5d77a3]">{d.taskId} · {d.workType || '–'}</div>
      </td>
      <td colSpan={4} className="p-0">
        <KeepForm action={(fd) => { setDirty(false); action(fd); }} onChange={() => setDirty(true)} className="grid grid-cols-[1fr_140px_140px_auto] items-center gap-2 px-3 py-2">
          <input type="hidden" name="subId" value={d.id} />
          <input type="hidden" name="projectId" value={projectId} />
          <select className="inp" name="assignee" defaultValue={d.assignee}>
            <option value="">Not assigned</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
          <input className={`inp ${d.late ? 'border-red-300 text-red-700' : ''}`} type="date" name="due" defaultValue={d.due} />
          <select className="inp" name="status" defaultValue={d.status}>{L.taskStatus.map((x) => <option key={x}>{x}</option>)}</select>
          <div className="w-16 text-right">
            {dirty ? <Submit className="btn-primary px-2 py-1 text-xs" pendingText="…">Save</Submit> : state?.message ? <Badge tone={state.ok ? 'green' : 'red'}>{state.ok ? 'Saved' : 'Error'}</Badge> : null}
          </div>
        </KeepForm>
        {state && !state.ok && <p className="px-3 pb-2 text-xs text-red-600">{state.message}</p>}
      </td>
      <td className="whitespace-nowrap text-right">
        <Link className="mr-2 text-xs link" href={`/admin/item/deliverables/${d.id}`}>Edit</Link>
        <ArchiveButton board="deliverables" itemId={d.id} what={`“${d.name}”`} />
      </td>
    </tr>
  );
}

export function CategoryForm({ projectId, current, categories, action }: { projectId: string; current: string; categories: { productId: string; name: string }[]; action: (prev: import('@/lib/types').ActionResult | null, fd: FormData) => Promise<import('@/lib/types').ActionResult> }) {
  const [state, dispatch] = useActionState(action, null);
  return (
    <KeepForm action={dispatch} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <div>
        <label className="lbl">Category (group)</label>
        <select className="inp" name="productId" defaultValue={current}>
          {categories.map((c) => <option key={c.productId} value={c.productId}>{c.name}</option>)}
        </select>
      </div>
      <Submit className="btn-ghost">Move</Submit>
      {state?.message && <span className={`text-xs ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.message}</span>}
    </KeepForm>
  );
}
