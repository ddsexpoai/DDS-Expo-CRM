'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { archiveItem, fileLinks, moveItem, saveItem } from '@/lib/crud';
import type { Field, FieldValues, RelOptions } from '@/lib/fields';
import type { ActionResult } from '@/lib/types';

/** One input for one CRM field. */
export function FieldInput({ f, value, options, prefix = '' }: { f: Field; value: string | string[] | undefined; options?: RelOptions; prefix?: string }) {
  const v = Array.isArray(value) ? value : value ?? '';
  const common = { name: f.key, id: `f-${prefix}${f.key}`, className: 'inp' };
  switch (f.type) {
    case 'long':
      return <textarea {...common} rows={3} defaultValue={String(v)} />;
    case 'date':
      return <input {...common} type="date" defaultValue={String(v)} />;
    case 'hour':
      return <input {...common} type="time" defaultValue={String(v)} />;
    case 'number':
      return <input {...common} inputMode="decimal" defaultValue={String(v)} />;
    case 'link':
      return <input {...common} type="url" placeholder="https://" defaultValue={String(v)} />;
    case 'phone':
      return <input {...common} type="tel" defaultValue={String(v)} />;
    case 'email':
      return <input {...common} type="email" defaultValue={String(v)} />;
    case 'status': {
      const opts = [...new Set([...(f.options || []), ...(v ? [String(v)] : [])])];
      return (
        <select {...common} defaultValue={String(v)}>
          <option value="">–</option>
          {opts.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    }
    case 'relation': {
      const list = (f.target && options?.[f.target]) || [];
      const chosen = Array.isArray(v) ? v : v ? [v] : [];
      if (f.multi)
        return (
          <div className="flex max-h-40 flex-wrap gap-x-3 gap-y-1 overflow-y-auto rounded-lg border border-[#dce8fa] p-2">
            {list.map((o) => (
              <label key={o.id} className="flex items-center gap-1 text-sm"><input type="checkbox" name={f.key} value={o.id} defaultChecked={chosen.includes(o.id)} />{o.name}</label>
            ))}
          </div>
        );
      return (
        <select {...common} defaultValue={chosen[0] || ''}>
          <option value="">None</option>
          {list.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      );
    }
    default:
      return <input {...common} defaultValue={String(v)} />;
  }
}

/** Edit form for one item: every listed field, saved together to Monday. */
export function ItemEditor({ board, itemId, fields, values, options, cols = 3, saveLabel = 'Save to Monday' }: {
  board: string; itemId: string; fields: Field[]; values: FieldValues; options?: RelOptions; cols?: 2 | 3 | 4; saveLabel?: string;
}) {
  const [state, action] = useActionState(saveItem.bind(null, board, itemId), null);
  const grid = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }[cols];
  return (
    <KeepForm action={action} className="space-y-3">
      <div className={`grid gap-3 ${grid}`}>
        {fields.map((f) => (
          <div key={f.key} className={f.wide ? 'sm:col-span-full' : ''}>
            <input type="hidden" name="__f" value={f.key} />
            <label className="lbl" htmlFor={`f-${itemId}-${f.key}`}>{f.label}</label>
            <FieldInput f={f} value={values[f.key]} options={options} prefix={`${itemId}-`} />
          </div>
        ))}
      </div>
      <Notice state={state} />
      <Submit>{saveLabel}</Submit>
    </KeepForm>
  );
}

/** Fields for a new item (no values yet), used inside an add form. */
export function NewFields({ fields, options, values = {} }: { fields: Field[]; options?: RelOptions; values?: FieldValues }) {
  return (
    <>
      {fields.map((f) => (
        <div key={f.key} className={f.wide ? 'sm:col-span-full' : ''}>
          <input type="hidden" name="__f" value={f.key} />
          <label className="lbl" htmlFor={`f-${f.key}`}>{f.label}</label>
          <FieldInput f={f} value={values[f.key]} options={options} />
        </div>
      ))}
    </>
  );
}

export function AddForm({ action, fields, options, values, children, cols = 3, label = 'Add' }: {
  action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>; fields: Field[]; options?: RelOptions; values?: FieldValues;
  children?: React.ReactNode; cols?: 2 | 3 | 4; label?: string;
}) {
  const [state, dispatch] = useActionState(action, null);
  const grid = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }[cols];
  return (
    <KeepForm key={state?.ok ? state.message : 'add'} action={dispatch} className="space-y-3">
      <div className={`grid gap-3 ${grid}`}>
        {children}
        <NewFields fields={fields} options={options} values={values} />
      </div>
      <Notice state={state} />
      <Submit>{label}</Submit>
    </KeepForm>
  );
}

export function MoveGroup({ board, itemId, groups, current, label = 'Move to group' }: { board: string; itemId: string; groups: { id: string; title: string }[]; current: string; label?: string }) {
  const [state, action] = useActionState(moveItem.bind(null, board, itemId), null);
  return (
    <KeepForm action={action} className="flex flex-wrap items-end gap-2">
      <div>
        <label className="lbl">{label}</label>
        <select className="inp" name="group" defaultValue={current}>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
        </select>
      </div>
      <Submit className="btn-ghost">Move</Submit>
      {state?.message && <span className={`text-xs ${state.ok ? 'text-emerald-700' : 'text-red-600'}`}>{state.message}</span>}
    </KeepForm>
  );
}

export function ArchiveButton({ board, itemId, what = 'this item', after }: { board: string; itemId: string; what?: string; after?: string }) {
  const [state, setState] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  if (state?.ok) {
    return (
      <span className="text-xs text-emerald-700">
        {state.message} {after && <a className="link" href={after}>Continue</a>}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        className="btn-danger px-2.5 py-1 text-xs"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Archive ${what}? It is kept in Monday's archive for 30 days.`)) return;
          start(async () => setState(await archiveItem(board, itemId, null)));
        }}
      >
        {pending ? '…' : 'Archive'}
      </button>
      {state && !state.ok && <span className="text-xs text-red-600">{state.message}</span>}
    </span>
  );
}

const IMG = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
const VID = ['mp4', 'webm', 'mov', 'm4v'];

/** Shows the files attached to work entries: pictures and videos inline, other files as links. */
export function FilesViewer({ ids, autoload = false, big = false }: { ids: string[]; autoload?: boolean; big?: boolean }) {
  const [files, setFiles] = useState<Record<string, { name: string; url: string; ext: string }[]> | null>(null);
  const [pending, start] = useTransition();
  const load = () => start(async () => setFiles(await fileLinks(ids)));
  useEffect(() => {
    if (autoload && ids.length) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoload, ids.join(',')]);
  if (!files)
    return (
      <button type="button" className="text-xs link" onClick={load} disabled={pending}>
        {pending ? 'Loading files…' : 'Show files'}
      </button>
    );
  const all = ids.flatMap((id) => files[id] || []);
  if (!all.length) return <span className="text-xs text-[#8aa2c8]">No files attached</span>;
  return (
    <div className={`grid gap-2 ${big ? 'sm:grid-cols-2' : 'grid-cols-3'}`}>
      {all.map((f) => (
        <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-[#dce8fa] bg-[#f7faff] hover:border-brand-500">
          {IMG.includes(f.ext) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.url} alt={f.name} className={`w-full object-contain ${big ? 'max-h-80' : 'h-24'}`} />
          ) : VID.includes(f.ext) ? (
            <video src={f.url} controls className={`w-full ${big ? 'max-h-80' : 'h-24'}`} />
          ) : (
            <div className="flex h-16 items-center justify-center px-2 text-center text-xs text-brand-700">{f.ext.toUpperCase() || 'FILE'}</div>
          )}
          <div className="truncate px-2 py-1 text-[11px] text-[#4b648f]">{f.name}</div>
        </a>
      ))}
    </div>
  );
}
