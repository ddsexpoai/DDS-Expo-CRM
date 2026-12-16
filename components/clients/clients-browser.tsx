'use client';

import { Plus, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useMemo, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { type ClientOption, useClientSearch } from '@/components/projects/client-search';
import { Empty } from '@/components/ui';
import { createClient } from '@/lib/actions';
import { phoneKey, similarName } from '@/lib/util';

export function ClientsBrowser({ clients }: { clients: ClientOption[] }) {
  const search = useClientSearch(clients);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [nc, setNc] = useState({ name: '', phone: '' });
  const [state, action] = useActionState(createClient, null);
  const shown = useMemo(
    () => (q ? search(q, 30) : clients.filter((c) => c.projects.some((p) => ['Running', 'Not started'].includes(p.status))).slice(0, 60)),
    [q, clients, search],
  );
  const dupes = useMemo(() => {
    const pk = phoneKey(nc.phone);
    return clients
      .filter((c) => (pk.length >= 10 && phoneKey(c.phone) === pk) || (nc.name.length >= 3 && similarName(c.name, nc.name)))
      .slice(0, 3);
  }, [nc, clients]);

  return (
    <div className="space-y-4">
      <div className="card animate-enter p-4">
        <div className="flex gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c96bf]" />
            <input
              className="inp pl-9"
              autoFocus
              placeholder="Search name, phone, contact, city or DDS-C ID"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button type="button" className={adding ? 'btn-ghost shrink-0' : 'btn-primary shrink-0'} onClick={() => setAdding(!adding)}>
            {adding ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{adding ? 'Close' : 'Add client'}</span>
          </button>
        </div>

        {adding && (
          <KeepForm action={action} className="animate-enter mt-4 space-y-4 border-t border-[#e6effd] pt-4">
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="lbl">Business name *</label>
                <input className="inp" name="newName" required value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
              </div>
              <div>
                <label className="lbl">Phone *</label>
                <input className="inp" name="newPhone" type="tel" required value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} />
              </div>
              <div>
                <label className="lbl">Contact person</label>
                <input className="inp" name="newContact" />
              </div>
              <div>
                <label className="lbl">City</label>
                <input className="inp" name="newCity" />
              </div>
              <div>
                <label className="lbl">Business type</label>
                <input className="inp" name="newBusinessType" />
              </div>
              <div>
                <label className="lbl">Email</label>
                <input className="inp" name="newEmail" type="email" />
              </div>
            </div>
            {dupes.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
                Already in the CRM?{' '}
                {dupes.map((c) => (
                  <Link key={c.id} className="link mr-2" href={`/admin/clients/${c.id}`}>
                    {c.name} ({c.cid || c.phone})
                  </Link>
                ))}
                <label className="mt-2 flex items-center gap-2">
                  <input type="checkbox" name="force" value="1" className="accent-brand-600" /> It’s a different business, add it anyway
                </label>
              </div>
            )}
            <Notice state={state} />
            <Submit>Add client</Submit>
          </KeepForm>
        )}
      </div>

      <div className="card animate-enter stagger-2 divide-y divide-[#edf3fc] overflow-hidden">
        {!q && (
          <p className="bg-[#fcfdff] px-5 py-2.5 text-xs font-medium text-[#5c76a3]">
            Clients with open projects. Search above to find anyone else.
          </p>
        )}
        {shown.map((c) => (
          <Link
            key={c.id}
            href={`/admin/clients/${c.id}`}
            className="block px-5 py-3.5 transition-colors duration-150 hover:bg-[#f5f9ff]"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-display text-[15px] font-semibold text-[#0f2557]">{c.name}</span>
              <span className="font-mono text-xs text-[#647da8]">{c.cid}</span>
            </div>
            <div className="mt-0.5 text-xs text-[#5d77a3]">
              {[c.contact, c.phone, c.city].filter(Boolean).join(' · ')}
            </div>
            {c.projects.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#455c82]">
                {c.projects.map((p, i) => (
                  <span key={i} className="inline-flex items-center gap-1">
                    {i > 0 && <span className="text-[#c0d3f0]" aria-hidden="true">/</span>}
                    <span className="font-medium text-brand-700">{p.category}</span>
                    <span className="text-[#6d86b0]">({p.status})</span>
                  </span>
                ))}
              </div>
            )}
          </Link>
        ))}
        {!shown.length && <Empty>No client matches.</Empty>}
      </div>
    </div>
  );
}
