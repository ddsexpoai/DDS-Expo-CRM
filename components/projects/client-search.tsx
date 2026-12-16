'use client';

import Fuse from 'fuse.js';
import { Check } from 'lucide-react';
import { useMemo } from 'react';
import { digits, norm } from '@/lib/util';

export type ClientOption = {
  id: string;
  name: string;
  cid: string;
  contact: string;
  phone: string;
  city: string;
  businessType: string;
  projects: { name: string; category: string; status: string }[];
};

type Indexed = ClientOption & { n: string; d: string };

/**
 * Client search that forgives spacing, dots, capitals and small typos ("avs vastra", "AVSVastra", "A.V.S"),
 * and also matches phone digits, contact person, city and DDS-C ID.
 */
export function useClientSearch(clients: ClientOption[]) {
  const indexed: Indexed[] = useMemo(() => clients.map((c) => ({ ...c, n: norm(c.name), d: digits(c.phone) })), [clients]);
  const fuse = useMemo(
    () =>
      new Fuse(indexed, {
        keys: [
          { name: 'name', weight: 0.45 },
          { name: 'n', weight: 0.25 },
          { name: 'contact', weight: 0.1 },
          { name: 'city', weight: 0.05 },
          { name: 'cid', weight: 0.15 },
        ],
        threshold: 0.38,
        ignoreLocation: true,
        includeScore: true,
      }),
    [indexed],
  );
  return (q: string, limit = 8): ClientOption[] => {
    const query = q.trim();
    if (!query) return [];
    const k = norm(query);
    const dq = digits(query);
    const out = new Map<string, { c: ClientOption; score: number }>();
    if (dq.length >= 4) for (const c of indexed) if (c.d.includes(dq)) out.set(c.id, { c, score: 0 });
    if (k)
      for (const c of indexed)
        if (c.n.includes(k) || norm(c.cid) === k)
          out.set(c.id, { c, score: Math.min(out.get(c.id)?.score ?? 1, c.n.startsWith(k) ? 0.01 : 0.05) });
    for (const r of fuse.search(query, { limit: 20 }))
      if (!out.has(r.item.id)) out.set(r.item.id, { c: r.item, score: (r.score ?? 1) + 0.1 });
    return [...out.values()]
      .sort((a, b) => a.score - b.score)
      .slice(0, limit)
      .map((x) => x.c);
  };
}

export function ClientCard({ c, onPick, picked }: { c: ClientOption; onPick?: () => void; picked?: boolean }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={`w-full rounded-xl border p-3.5 text-left transition-all duration-150 ${
        picked
          ? 'border-brand-500 bg-brand-50/75 shadow-[0_2px_10px_rgba(29,78,216,0.1)]'
          : 'border-[#dce8fa] bg-white hover:border-brand-300 hover:bg-[#f7faff]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-display text-sm font-semibold text-[#0f2557]">
          {picked && (
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-white">
              <Check className="h-2.5 w-2.5" />
            </span>
          )}
          <span>{c.name}</span>
        </span>
        <span className="font-mono text-xs text-[#647da8]">{c.cid || 'no ID yet'}</span>
      </div>
      <div className="mt-1 text-xs text-[#5d77a3]">
        {[c.contact, c.phone, c.city, c.businessType].filter(Boolean).join(' · ') || 'No contact details'}
      </div>
      {c.projects.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#455c82]">
          {c.projects.map((p, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              {i > 0 && <span className="text-[#c0d3f0]" aria-hidden="true">·</span>}
              <span className="font-medium text-brand-700">{p.category}</span>
              <span className="text-[#6d86b0]">({p.status})</span>
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-2 text-[11.5px] text-[#8ba2c7]">No projects yet</div>
      )}
    </button>
  );
}
