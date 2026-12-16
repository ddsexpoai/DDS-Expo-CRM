'use client';

import { useActionState, useMemo, useState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { ClientCard, type ClientOption, useClientSearch } from '@/components/projects/client-search';
import { recordPayment } from '@/lib/actions';
import { L } from '@/lib/config';
import { todayIST } from '@/lib/util';

export type PayClient = ClientOption & { projectList: { id: string; name: string }[] };
export type PayEmployee = { id: string; name: string; unpaid: { id: string; name: string; date: string; pay: number }[] };

export function PaymentForms({ clients, employees, presetClient, presetProject }: { clients: PayClient[]; employees: PayEmployee[]; presetClient?: string; presetProject?: string }) {
  const [tab, setTab] = useState<'in' | 'payout' | 'expense'>('in');
  return (
    <div className="card animate-enter overflow-hidden">
      <div className="border-b border-[#e6effd] bg-[#fcfdff] p-3">
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#e2ecfa] bg-[#f4f8ff] p-1">
          {([
            ['in', 'Money received'],
            ['payout', 'Employee payout'],
            ['expense', 'Expense'],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 sm:text-sm ${
                tab === k
                  ? 'bg-brand-600 text-white shadow-[0_2px_8px_rgba(29,78,216,0.24)]'
                  : 'text-[#4c6693] hover:text-[#0b1f44]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div key={tab} className="animate-fade p-5">
        {tab === 'in' && <MoneyIn key="in" clients={clients} presetClient={presetClient} presetProject={presetProject} />}
        {tab === 'payout' && <Payout key="payout" employees={employees} />}
        {tab === 'expense' && <Expense key="expense" />}
      </div>
    </div>
  );
}

function Common() {
  return (
    <>
      <div>
        <label className="lbl">Date</label>
        <input className="inp" type="date" name="date" defaultValue={todayIST()} required />
      </div>
      <div>
        <label className="lbl">Mode</label>
        <select className="inp" name="mode" defaultValue="UPI">
          {L.payMode.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>
    </>
  );
}

function MoneyIn({ clients, presetClient, presetProject }: { clients: PayClient[]; presetClient?: string; presetProject?: string }) {
  const [state, action] = useActionState(recordPayment, null);
  const search = useClientSearch(clients);
  const [q, setQ] = useState('');
  const [clientId, setClientId] = useState(presetClient || '');
  const client = clients.find((c) => c.id === clientId);
  const results = useMemo(() => search(q, 5), [q, search]);
  return (
    <KeepForm action={action} className="space-y-4">
      <input type="hidden" name="kind" value="in" />
      {client ? (
        <div className="space-y-2">
          <ClientCard c={client} picked />
          <button type="button" className="text-xs link" onClick={() => setClientId('')}>
            Change client
          </button>
          <input type="hidden" name="clientId" value={client.id} />
        </div>
      ) : (
        <div className="space-y-2">
          <label className="lbl">Who paid?</label>
          <input className="inp" placeholder="Search client name, phone or ID" value={q} onChange={(e) => setQ(e.target.value)} />
          {results.map((c) => (
            <ClientCard key={c.id} c={c} onPick={() => setClientId(c.id)} />
          ))}
        </div>
      )}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="lbl">For project</label>
          <select className="inp" name="projectId" defaultValue={presetProject || ''}>
            <option value="">Not for one project</option>
            {client?.projectList.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="lbl">Amount (₹)</label>
          <input className="inp font-mono" name="amount" inputMode="decimal" required />
        </div>
        <Common />
        <div>
          <label className="lbl">Set project payment to</label>
          <select className="inp" name="payStatus" defaultValue="">
            <option value="">Leave as is</option>
            <option>Partly paid</option>
            <option>Paid</option>
          </select>
        </div>
        <div>
          <label className="lbl">Reference / invoice no.</label>
          <input className="inp" name="ref" />
        </div>
        <div className="sm:col-span-2">
          <label className="lbl">Notes</label>
          <input className="inp" name="notes" />
        </div>
      </div>
      <Notice state={state} />
      <Submit>Save payment</Submit>
    </KeepForm>
  );
}

function Payout({ employees }: { employees: PayEmployee[] }) {
  const [state, action] = useActionState(recordPayment, null);
  const [eid, setEid] = useState('');
  const emp = employees.find((e) => e.id === eid);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const total = (emp?.unpaid || []).filter((r) => checked[r.id] ?? true).reduce((t, r) => t + r.pay, 0);
  const [amount, setAmount] = useState('');
  return (
    <KeepForm action={action} className="space-y-4">
      <input type="hidden" name="kind" value="payout" />
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="lbl">Employee</label>
          <select
            className="inp"
            name="employeeId"
            value={eid}
            onChange={(e) => {
              setEid(e.target.value);
              setChecked({});
              setAmount('');
            }}
            required
          >
            <option value="" disabled>Choose</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {e.unpaid.length ? ` · ${e.unpaid.length} unpaid` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
      {emp && (
        <div className="overflow-hidden rounded-lg border border-[#dce8fa]">
          <p className="border-b border-[#e6effd] bg-[#f7faff] px-3.5 py-2 text-xs text-[#54709e]">
            Approved, unpaid work. Ticked rows are marked Paid in the Work Log.
          </p>
          <ul className="max-h-56 divide-y divide-[#edf3fc] overflow-y-auto text-sm">
            {emp.unpaid.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#f7faff]">
                <input
                  type="checkbox"
                  name="rows"
                  value={r.id}
                  className="accent-brand-600"
                  checked={checked[r.id] ?? true}
                  onChange={(e) => setChecked({ ...checked, [r.id]: e.target.checked })}
                />
                <span className="flex-1 truncate font-medium text-[#152647]">{r.name}</span>
                <span className="font-mono text-xs text-[#647da8]">{r.date}</span>
                <span className="w-16 text-right font-mono font-semibold tabular-nums text-[#0b1f44]">₹{r.pay}</span>
              </li>
            ))}
            {!emp.unpaid.length && <li className="px-3.5 py-3 text-sm text-[#5d77a3]">No approved, unpaid work with a pay amount.</li>}
          </ul>
        </div>
      )}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label className="lbl">Amount (₹)</label>
          <input
            className="inp font-mono"
            name="amount"
            inputMode="decimal"
            value={amount || (total ? String(total) : '')}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <Common />
        <div>
          <label className="lbl">Period covered</label>
          <input className="inp" name="period" placeholder="e.g. 1–15 Dec" />
        </div>
        <div className="sm:col-span-2">
          <label className="lbl">Notes</label>
          <input className="inp" name="notes" />
        </div>
      </div>
      <Notice state={state} />
      <Submit>Save payout</Submit>
    </KeepForm>
  );
}

function Expense() {
  const [state, action] = useActionState(recordPayment, null);
  return (
    <KeepForm action={action} className="space-y-4">
      <input type="hidden" name="kind" value="expense" />
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label className="lbl">Type</label>
          <select className="inp" name="type">
            {['Ad spend', 'Hosting / domain', 'Software / tools', 'Other expense'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="lbl">What for</label>
          <input className="inp" name="name" placeholder="e.g. Hostinger renewal" required />
        </div>
        <div>
          <label className="lbl">Amount (₹)</label>
          <input className="inp font-mono" name="amount" inputMode="decimal" required />
        </div>
        <Common />
        <div className="sm:col-span-2">
          <label className="lbl">Notes</label>
          <input className="inp" name="notes" />
        </div>
      </div>
      <Notice state={state} />
      <Submit>Save expense</Submit>
    </KeepForm>
  );
}
