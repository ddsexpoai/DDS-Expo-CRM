'use client';

import { useActionState, useMemo, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { submitWork } from '@/lib/actions';
import { L, MAX_UPLOAD_BYTES, VIDEO_TYPES, WEBSITE_TYPES } from '@/lib/config';
import type { ProjectOption, TaskOption } from '@/lib/member';
import { fmtDate, todayIST } from '@/lib/util';

type Mode = 'mine' | 'project' | 'other';

export function SubmitForm({ tasks, projects, preset, as }: { tasks: TaskOption[]; projects: ProjectOption[]; preset?: string; as?: string }) {
  const [state, action] = useActionState(submitWork, null);
  const presetInMine = !!preset && tasks.some((t) => t.ref === preset);
  const presetProject = preset && !presetInMine ? projects.find((p) => p.deliverables.some((d) => d.ref === preset)) : undefined;
  const [mode, setMode] = useState<Mode>(presetProject ? 'project' : tasks.length || !projects.length ? 'mine' : 'project');
  const [task, setTask] = useState(presetInMine ? preset! : presetProject ? preset! : '');
  const [projectId, setProjectId] = useState(presetProject?.id || '');
  const [workType, setWorkType] = useState('');
  const [fileError, setFileError] = useState('');

  const project = projects.find((p) => p.id === projectId);
  const chosenType = useMemo(() => {
    if (mode === 'mine') return tasks.find((t) => t.ref === task)?.workType || '';
    if (mode === 'project') return project?.deliverables.find((d) => d.ref === task)?.workType || '';
    return workType;
  }, [mode, task, tasks, project, workType]);
  const type = workType || chosenType;
  const isWeb = WEBSITE_TYPES.includes(type);
  const isVideo = VIDEO_TYPES.includes(type);

  return (
    <KeepForm action={action} className="space-y-5" encType="multipart/form-data">
      {as && <input type="hidden" name="as" value={as} />}
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-semibold">What did you work on?</h2>
        <div className="mb-3 grid grid-cols-3 rounded-lg bg-slate-100 p-1 text-sm">
          {([['mine', `My tasks (${tasks.length})`], ['project', 'Another project task'], ['other', 'Other work']] as const).map(([k, label]) => (
            <button key={k} type="button" onClick={() => { setMode(k); setTask(k === 'other' ? 'o' : ''); }} className={`rounded-md px-2 py-1.5 ${mode === k ? 'bg-white font-medium shadow-sm' : 'text-slate-500'}`}>{label}</button>
          ))}
        </div>
        {mode === 'mine' && (
          tasks.length ? (
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {tasks.map((t) => (
                <label key={t.ref} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 ${task === t.ref ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                  <input type="radio" name="taskPick" className="mt-1" checked={task === t.ref} onChange={() => setTask(t.ref)} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{t.label}</span>
                    <span className="block truncate text-xs text-slate-500">{t.where} · {t.taskId}</span>
                  </span>
                  <span className={`shrink-0 text-xs ${t.due && t.due < todayIST() ? 'font-medium text-red-600' : 'text-slate-500'}`}>{t.due ? `due ${fmtDate(t.due)}` : ''}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No tasks are assigned to you. Use “Another project task” or “Other work”.</p>
          )
        )}
        {mode === 'project' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="lbl">Project</label>
              <select className="inp" value={projectId} onChange={(e) => { setProjectId(e.target.value); setTask(''); }}>
                <option value="">Choose the project</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="lbl">Deliverable</label>
              <select className="inp" value={task} onChange={(e) => setTask(e.target.value)} disabled={!project}>
                <option value="">Choose</option>
                {project?.deliverables.map((d) => <option key={d.ref} value={d.ref}>{d.label}</option>)}
              </select>
            </div>
          </div>
        )}
        {mode === 'other' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="lbl">What was it?</label><input className="inp" name="title" placeholder="e.g. Extra flyer for Diwali offer" required /></div>
            <div><label className="lbl">Client / business (if any)</label><input className="inp" name="clientName" /></div>
            <div>
              <label className="lbl">Project (if any)</label>
              <select className="inp" name="projectId" defaultValue="">
                <option value="">None</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>
        )}
        <input type="hidden" name="task" value={task} />
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-sm font-semibold">Details</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="lbl">Work type</label>
            <select className="inp" name="workType" value={type} onChange={(e) => setWorkType(e.target.value)}>
              <option value="">Choose</option>
              {[...new Set([...(chosenType && chosenType !== 'Payment' ? [chosenType] : []), ...L.workTypes])].map((w) => <option key={w}>{w}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="lbl">Status</label>
            <select className="inp" name="status" defaultValue="Submitted">
              <option value="Submitted">Done: ready for review</option>
              <option value="In progress">Still working on it</option>
            </select>
          </div>
          <div><label className="lbl">Work date</label><input className="inp" type="date" name="workDate" defaultValue={todayIST()} required /></div>
          <div><label className="lbl">Start time</label><input className="inp" type="time" name="start" required /></div>
          <div><label className="lbl">End time</label><input className="inp" type="time" name="end" required /></div>
          <div><label className="lbl">Revisions</label><input className="inp" name="revisions" inputMode="numeric" placeholder="0" /></div>
          <div className="sm:col-span-2">
            <label className="lbl">File (up to 4 MB)</label>
            <input
              className="inp file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-2 file:py-1 file:text-brand-700" type="file" name="file"
              onChange={(e) => { const f = e.target.files?.[0]; setFileError(f && f.size > MAX_UPLOAD_BYTES ? 'This file is over 4 MB. Put it on Google Drive or YouTube and paste the link instead.' : ''); if (f && f.size > MAX_UPLOAD_BYTES) e.target.value = ''; }}
            />
            {fileError && <p className="mt-1 text-xs text-red-600">{fileError}</p>}
          </div>
          <div className="sm:col-span-2"><label className="lbl">Link (Drive, YouTube, live post or page)</label><input className="inp" name="link" type="url" placeholder="https://" /></div>
          {isWeb && (
            <div><label className="lbl">Website token no.</label><input className="inp" name="token" inputMode="numeric" /></div>
          )}
          {isVideo && (
            <>
              <div><label className="lbl">Video duration (sec)</label><input className="inp" name="duration" inputMode="numeric" /></div>
              <div>
                <label className="lbl">Posted?</label>
                <select className="inp" name="posted" defaultValue="">
                  <option value="">Choose</option>
                  {L.posted.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <span className="lbl">Posted on</span>
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1">
                  {L.postedOn.map((x) => <label key={x} className="flex items-center gap-1 text-sm"><input type="checkbox" name="postedOn" value={x} />{x}</label>)}
                </div>
              </div>
            </>
          )}
          <div className="sm:col-span-4">
            <label className="lbl">{isWeb ? 'Change details' : 'Notes for the admin'}</label>
            <textarea className="inp" name="changes" rows={3} placeholder={isWeb ? 'What did you change on the site?' : 'Anything the admin should know'} />
          </div>
        </div>
      </section>

      <Notice state={state} />
      <div className="flex items-center gap-3">
        <Submit pendingText="Saving to Monday…">Submit work</Submit>
        {!task && <span className="text-xs text-slate-500">Choose the task first.</span>}
      </div>
    </KeepForm>
  );
}
