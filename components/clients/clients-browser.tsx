'use client';

import Link from 'next/link';
import { useActionState, useMemo, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { type ClientOption, useClientSearch } from '@/components/projects/client-search';
import { createClient } from '@/lib/actions';
import { phoneKey, similarName } from '@/lib/util';

export function ClientsBrowser({ clients }: { clients: ClientOption[] }) {
  const search = useClientSearch(clients);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [nc, setNc] = useState({ name: '', phone: '' });
  const [state, action] = useActionState(createClient, null);
  const shown = useMemo(() => (q ? search(q, 30) : clients.filter((c) => c.projects.some((p) => ['Running', 'Not started'].includes(p.status))).slice(0, 60)), [q, clients, search]);
  const dupes = useMemo(() => {
    const pk = phoneKey(nc.phone);
    return clients.filter((c) => (pk.length >= 10 && phoneKey(c.phone) === pk) || (nc.name.length >= 3 && similarName(c.name, nc.name))).slice(0, 3);
  }, [nc, clients]);
  return (
    <div className="space-y-4">
      <div className="card p-3">
        <div className="flex gap-2">
          <input className="inp" autoFocus placeholder="Search name, phone, contact, city or DDS-C ID" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className="btn-ghost shrink-0" onClick={() => setAdding(!adding)}>{adding ? 'Close' : '+ Add client'}</button>
        </div>
        {adding && (
          <KeepForm action={action} className="mt-3 space-y-3 border-t border-slate-100">
            <div className="grid gap-3 pt-3 sm:grid-cols-3">
              <div><label className="lbl">Business name *</label><input className="inp" name="newName" required value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} /></div>
              <div><label className="lbl">Phone *</label><input className="inp" name="newPhone" type="tel" required value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} /></div>
              <div><label className="lbl">Contact person</label><input className="inp" name="newContact" /></div>
              <div><label className="lbl">City</label><input className="inp" name="newCity" /></div>
              <div><label className="lbl">Business type</label><input className="inp" name="newBusinessType" /></div>
              <div><label className="lbl">Email</label><input className="inp" name="newEmail" type="email" /></div>
            </div>
            {dupes.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Already in the CRM? {dupes.map((c) => <Link key={c.id} className="link mr-2" href={`/admin/clients/${c.id}`}>{c.name} ({c.cid || c.phone})</Link>)}
                <label className="mt-2 flex items-center gap-2"><input type="checkbox" name="force" value="1" /> It’s a different business, add it anyway</label>
              </div>
            )}
            <Notice state={state} />
            <Submit>Add client</Submit>
          </KeepForm>
        )}
      </div>
      <div className="card divide-y divide-slate-100">
        {!q && <p className="px-4 py-2 text-xs text-slate-500">Clients with open projects. Search to find anyone else.</p>}
        {shown.map((c) => (
          <Link key={c.id} href={`/admin/clients/${c.id}`} className="block px-4 py-3 hover:bg-slate-50">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium">{c.name}</span>
              <span className="text-xs text-slate-500">{c.cid}</span>
            </div>
            <div className="text-xs text-slate-500">{[c.contact, c.phone, c.city].filter(Boolean).join(' · ')}</div>
            {c.projects.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {c.projects.map((p, i) => <span key={i} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{p.category} · {p.status}</span>)}
              </div>
            )}
          </Link>
        ))}
        {!shown.length && <p className="py-8 text-center text-sm text-slate-500">No client matches.</p>}
      </div>
    </div>
  );
}
