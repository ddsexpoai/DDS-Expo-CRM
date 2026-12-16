'use client';

import { RefreshCw } from 'lucide-react';
import { useTransition } from 'react';
import { refreshData } from '@/lib/actions';

export function RefreshButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#cddcf4] bg-white px-3 py-2 text-xs font-medium text-brand-700 transition-all duration-150 hover:border-brand-300 hover:bg-brand-50 active:scale-[0.98] disabled:opacity-55"
      disabled={pending}
      onClick={() => start(() => refreshData())}
    >
      <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${pending ? 'animate-spin' : ''}`} />
      <span>{pending ? 'Syncing…' : 'Refresh from Monday'}</span>
    </button>
  );
}
