'use client';

import { useActionState, useMemo, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { createProject } from '@/lib/actions';
import { addDays, digits, fmtDate, phoneKey, similarName, todayIST } from '@/lib/util';
import { ClientCard, type ClientOption, useClientSearch } from './client-search';

export type ProductOption = {
  id: string; name: string; code: string; billing: string;
  deliverables: { name: string; day: number; workType: string; code: string }[];
};

export function NewProject({ clients, products, employees, preset }: { clients: ClientOption[]; products: ProductOption[]; employees: { id: string; name: string }[]; preset?: string }) {
  const [state, action] = useActionState(createProject, null);
  const search = useClientSearch(clients);
  const [q, setQ] = useState('');
  const [clientId, setClientId] = useState(preset || '');
  const [adding, setAdding] = useState(false);
  const [nc, setNc] = useState({ name: '', contact: '', phone: '', email: '', businessType: '', city: '' });
  const [productId, setProductId] = useState('');
  const [start, setStart] = useState(todayIST());

  const results = useMemo(() => search(q), [q, search]);
  const client = clients.find((c) => c.id === clientId);
  const product = products.find((p) => p.id === productId);
  const workTypes = useMemo(() => [...new Set((product?.deliverables || []).map((d) => d.workType).filter((w) => w && w !== 'Payment'))], [product]);
  const dupes = useMemo(() => {
    if (!adding) return [];
    const pk = phoneKey(nc.phone);
    return clients.filter((c) => (pk.length >= 10 && phoneKey(c.phone) === pk) || (nc.name.length >= 3 && similarName(c.name, nc.name))).slice(0, 3);
  }, [adding, nc, clients]);
  const clientName = client?.name || nc.name;
  const ready = (client || (adding && nc.name && digits(nc.phone).length >= 10)) && product;

  return (
    <KeepForm action={action} className="space-y-6">
      {/* 1. client */}
      <section className="card p-4">
        <h2 className="mb-1 text-sm font-semibold">1. Client</h2>
        <p className="mb-3 text-xs text-slate-500">Search by business name, phone number, contact person, city or DDS-C ID. Spaces, dots and small typos don’t matter.</p>
        {client ? (
          <div className="space-y-2">
            <ClientCard c={client} picked />
            <button type="button" className="text-xs link" onClick={() => setClientId('')}>Change client</button>
            <input type="hidden" name="clientId" value={client.id} />
          </div>
        ) : adding ? (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['name', 'Business name *', 'text'], ['phone', 'Phone number *', 'tel'], ['contact', 'Contact person', 'text'],
                ['city', 'City', 'text'], ['businessType', 'Business type', 'text'], ['email', 'Email', 'email'],
              ] as const).map(([k, label, type]) => (
                <div key={k}>
                  <label className="lbl">{label}</label>
                  <input
                    className="inp" type={type} name={`new${k[0].toUpperCase()}${k.slice(1)}`} value={nc[k]}
                    onChange={(e) => setNc({ ...nc, [k]: e.target.value })} required={k === 'name' || k === 'phone'}
                  />
                </div>
              ))}
            </div>
            {dupes.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="mb-2 text-sm font-medium text-amber-900">This looks like a client you already have:</p>
                <div className="space-y-2">
                  {dupes.map((c) => <ClientCard key={c.id} c={c} onPick={() => { setClientId(c.id); setAdding(false); }} />)}
                </div>
                <label className="mt-2 flex items-center gap-2 text-sm text-amber-900">
                  <input type="checkbox" name="force" value="1" /> It’s a different business, add it anyway
                </label>
              </div>
            )}
            <button type="button" className="text-xs link" onClick={() => setAdding(false)}>Back to search</button>
          </div>
        ) : (
          <div className="space-y-3">
            <input className="inp" autoFocus placeholder="e.g. AVS Vastra, 98480…, Ravi, Vizag, DDS-C-012" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && (
              <div className="space-y-2">
                {results.map((c) => <ClientCard key={c.id} c={c} onPick={() => setClientId(c.id)} />)}
                {!results.length && <p className="text-sm text-slate-500">No client matches “{q}”.</p>}
              </div>
            )}
            <button type="button" className="btn-ghost" onClick={() => { setAdding(true); setNc({ ...nc, name: /\d{4}/.test(q) ? '' : q, phone: /\d{4}/.test(q) ? q : '' }); }}>
              + Add a new client
            </button>
          </div>
        )}
      </section>

      {/* 2. category */}
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-semibold">2. Category</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <button
              key={p.id} type="button" onClick={() => setProductId(p.id)}
              className={`rounded-lg border p-3 text-left ${productId === p.id ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:bg-slate-50'}`}
            >
              <div className="text-sm font-medium">{p.name}</div>
              <div className="text-xs text-slate-500">{p.deliverables.length} deliverables{p.billing ? ` · ${p.billing}` : ''}</div>
            </button>
          ))}
        </div>
        <input type="hidden" name="productId" value={productId} />
        {product?.code === 'CUST' && (
          <div className="mt-3">
            <label className="lbl">Kind of custom work</label>
            <input className="inp" name="projectType" list="ptypes" placeholder="e.g. E-commerce website" />
            <datalist id="ptypes">
              {['E-commerce website', 'Mobile app', 'Web app', 'Special design', 'Video production'].map((x) => <option key={x} value={x} />)}
            </datalist>
          </div>
        )}
      </section>

      {/* 3. details */}
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-semibold">3. Details and team</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="lbl">Project name</label>
            <input className="inp" name="name" placeholder={clientName && product ? `${clientName} · ${product.name}` : 'Filled in from client and category'} />
          </div>
          <div>
            <label className="lbl">Start date</label>
            <input className="inp" type="date" name="start" value={start} onChange={(e) => setStart(e.target.value)} required />
          </div>
          <div>
            <label className="lbl">Status</label>
            <select className="inp" name="status" defaultValue="Running">
              <option>Running</option><option>Not started</option>
            </select>
          </div>
          <div>
            <label className="lbl">Delivery deadline (optional)</label>
            <input className="inp" type="date" name="deadline" />
          </div>
          <div className="sm:col-span-3">
            <label className="lbl">Scope / notes</label>
            <textarea className="inp" name="scope" rows={2} placeholder="What was agreed, special requests" />
          </div>
        </div>
        {workTypes.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-slate-600">Who does what (you can change each deliverable later)</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {workTypes.map((w) => (
                <label key={w} className="flex items-center gap-2 text-sm">
                  <span className="w-36 shrink-0 truncate text-slate-600">{w}</span>
                  <select className="inp" name={`assign:${w}`} defaultValue="">
                    <option value="">Not assigned</option>
                    {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}
        {product && (
          <details className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
            <summary className="cursor-pointer text-slate-700">{product.deliverables.length} deliverables will be added, with due dates from {fmtDate(start)}</summary>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {product.deliverables.map((d) => (
                <li key={d.code} className="flex justify-between gap-2 text-xs">
                  <span className="truncate">{d.name}</span>
                  <span className="shrink-0 text-slate-500">{fmtDate(addDays(start, d.day))}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <Notice state={state} />
      <div className="flex items-center gap-3">
        <Submit pendingText="Creating in Monday…">Create project</Submit>
        {!ready && <span className="text-xs text-slate-500">Choose the client and the category first.</span>}
      </div>
    </KeepForm>
  );
}
