'use client';

import { Plus } from 'lucide-react';
import { useActionState, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { createAiModule, createAiTask, updateAiModule, updateAiTask } from '@/lib/actions';
import { AI_GROUPS, L } from '@/lib/config';

type Emp = { id: string; name: string };

export function NewModule({ employees }: { employees: Emp[] }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createAiModule, null);
  if (!open) {
    return (
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        <span>Add AI module</span>
      </button>
    );
  }
  return (
    <KeepForm action={action} className="card animate-enter space-y-4 p-5">
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="lbl">Module name *</label>
          <input className="inp" name="name" required />
        </div>
        <div>
          <label className="lbl">Type *</label>
          <select className="inp" name="group" required defaultValue="">
            {[<option key="" value="" disabled>Choose</option>, ...AI_GROUPS.map((g) => <option key={g.group} value={g.group}>{g.name}</option>)]}
          </select>
        </div>
        <div className="sm:col-span-3">
          <label className="lbl">Our contribution</label>
          <textarea className="inp" name="contribution" rows={2} placeholder="What DDS Expo does in this module" />
        </div>
        <div>
          <label className="lbl">Module lead</label>
          <select className="inp" name="leadId" defaultValue="">
            <option value="">Choose</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="lbl">Team</label>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 rounded-lg border border-[#cddcf4] bg-[#fafcff] p-2.5">
            {employees.map((e) => (
              <label key={e.id} className="flex items-center gap-1.5 text-sm text-[#152647]">
                <input type="checkbox" name="teamIds" value={e.id} className="accent-brand-600" />
                {e.name}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="lbl">Stage</label>
          <select className="inp" name="stage" defaultValue="Planning">
            {L.aiStage.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="lbl">Priority</label>
          <select className="inp" name="priority" defaultValue="Medium">
            {L.priority.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="lbl">Module amount (₹)</label>
          <input className="inp font-mono" name="amount" inputMode="decimal" />
        </div>
        <div>
          <label className="lbl">Start</label>
          <input className="inp" type="date" name="start" />
        </div>
        <div>
          <label className="lbl">Target date</label>
          <input className="inp" type="date" name="target" />
        </div>
        <div>
          <label className="lbl">AI tools used</label>
          <input className="inp" name="tools" placeholder="ChatGPT, n8n, HeyGen" />
        </div>
        <div className="sm:col-span-3">
          <label className="lbl">Link</label>
          <input className="inp" name="link" placeholder="https://" />
        </div>
      </div>
      <Notice state={state} />
      <div className="flex gap-2">
        <Submit>Add module</Submit>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
    </KeepForm>
  );
}

export function ModuleEditor({ id, stage, priority, target, amount }: { id: string; stage: string; priority: string; target: string; amount: number | null }) {
  const [state, action] = useActionState(updateAiModule, null);
  return (
    <KeepForm action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="moduleId" value={id} />
      <select className="inp w-32" name="stage" defaultValue={stage} aria-label="Stage">
        {L.aiStage.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select className="inp w-28" name="priority" defaultValue={priority || 'Medium'} aria-label="Priority">
        {L.priority.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <input className="inp w-36" type="date" name="target" defaultValue={target} aria-label="Target date" />
      <input className="inp w-28 font-mono" name="amount" defaultValue={amount ?? ''} placeholder="Amount ₹" aria-label="Module amount" />
      <Submit className="btn-ghost px-3 py-2 text-xs" pendingText="…">Save</Submit>
      {state?.message && <span className={`text-xs font-medium ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.message}</span>}
    </KeepForm>
  );
}

export function TaskRow({
  t,
  employees,
}: {
  t: { id: string; name: string; taskId: string; assignee: string; due: string; amount: number | null; status: string; payment: string };
  employees: Emp[];
}) {
  const [state, action] = useActionState(updateAiTask, null);
  return (
    <KeepForm action={action} className="grid grid-cols-1 items-center gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_140px_90px_120px_120px_auto]">
      <input type="hidden" name="taskId" value={t.id} />
      <div className="min-w-0">
        <a className="block truncate text-sm font-medium text-[#0f2557] hover:text-brand-700" href={`/admin/item/aiTasks/${t.id}`}>{t.name}</a>
        <div className="font-mono text-xs text-[#5d77a3]">
          {t.taskId}
          {t.due ? ` · due ${t.due}` : ''}
        </div>
      </div>
      <select className="inp" name="assignee" defaultValue={t.assignee} aria-label="Assigned to">
        <option value="">Not assigned</option>
        {employees.map((e) => (
          <option key={e.id} value={e.id}>{e.name}</option>
        ))}
      </select>
      <input className="inp font-mono" name="amount" defaultValue={t.amount ?? ''} placeholder="₹" aria-label="Amount" />
      <select className="inp" name="status" defaultValue={t.status} aria-label="Status">
        {L.aiTaskStatus.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select className="inp" name="payment" defaultValue={t.payment || 'Unpaid'} aria-label="Payment">
        {L.payout.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <div className="flex items-center gap-1.5">
        <Submit className="btn-ghost px-2.5 py-1.5 text-xs" pendingText="…">Save</Submit>
        {state && <span className={`text-xs font-semibold ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.ok ? '✓' : state.message}</span>}
      </div>
    </KeepForm>
  );
}

export function NewTask({ moduleId, employees }: { moduleId: string; employees: Emp[] }) {
  const [state, action] = useActionState(createAiTask, null);
  return (
    <KeepForm key={state?.ok ? state.message : 'new'} action={action} className="grid grid-cols-1 gap-2 pt-3 sm:grid-cols-[minmax(0,1fr)_140px_140px_90px_auto]">
      <input type="hidden" name="moduleId" value={moduleId} />
      <input className="inp" name="name" placeholder="New task" required aria-label="Task name" />
      <select className="inp" name="assignee" defaultValue="" aria-label="Assign to">
        <option value="">Assign to</option>
        {employees.map((e) => (
          <option key={e.id} value={e.id}>{e.name}</option>
        ))}
      </select>
      <input className="inp" type="date" name="due" aria-label="Due date" />
      <input className="inp font-mono" name="amount" placeholder="₹" aria-label="Amount" />
      <Submit className="btn-primary px-3.5 text-xs" pendingText="…">Add task</Submit>
      {state?.message && <p className={`text-xs font-medium sm:col-span-5 ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.message}</p>}
    </KeepForm>
  );
}
