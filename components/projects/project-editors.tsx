'use client';

import { useActionState, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { Badge } from '@/components/ui';
import { updateDeliverable, updateProject } from '@/lib/actions';
import { L } from '@/lib/config';

type P = { id: string; status: string; payStatus: string; start: string; deadline: string; renewal: string; liveLink: string; scope: string };

export function ProjectEditor({ p }: { p: P }) {
  const [state, action] = useActionState(updateProject, null);
  return (
    <KeepForm action={action} className="space-y-3">
      <input type="hidden" name="projectId" value={p.id} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="lbl">Status</label>
          <select className="inp" name="status" defaultValue={p.status}>{L.projectStatus.map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <div>
          <label className="lbl">Payment</label>
          <select className="inp" name="payStatus" defaultValue={p.payStatus || 'Pending'}>{L.payStatus.map((x) => <option key={x}>{x}</option>)}</select>
        </div>
        <div>
          <label className="lbl">Live link</label>
          <input className="inp" name="liveLink" defaultValue={p.liveLink} placeholder="https://" />
        </div>
        <div>
          <label className="lbl">Start</label>
          <input className="inp" type="date" name="start" defaultValue={p.start} />
        </div>
        <div>
          <label className="lbl">Delivery deadline</label>
          <input className="inp" type="date" name="deadline" defaultValue={p.deadline} />
        </div>
        <div>
          <label className="lbl">Renewal date</label>
          <input className="inp" type="date" name="renewal" defaultValue={p.renewal} />
        </div>
        <div className="sm:col-span-3">
          <label className="lbl">Scope / notes</label>
          <textarea className="inp" name="scope" rows={2} defaultValue={p.scope} />
        </div>
      </div>
      <Notice state={state} />
      <Submit className="btn-ghost">Save project details</Submit>
    </KeepForm>
  );
}

type D = { id: string; name: string; taskId: string; workType: string; status: string; due: string; assignee: string; late: boolean };

export function DeliverableRow({ d, projectId, employees }: { d: D; projectId: string; employees: { id: string; name: string }[] }) {
  const [state, action] = useActionState(updateDeliverable, null);
  const [dirty, setDirty] = useState(false);
  return (
    <tr className={d.late ? 'bg-red-50/40' : ''}>
      <td className="max-w-xs">
        <div className="truncate font-medium">{d.name}</div>
        <div className="text-xs text-slate-500">{d.taskId} · {d.workType || '–'}</div>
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
    </tr>
  );
}
