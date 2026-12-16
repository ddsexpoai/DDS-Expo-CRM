'use client';

import { useTransition } from 'react';
import { refreshData } from '@/lib/actions';

export function RefreshButton() {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="text-xs text-brand-600 hover:underline disabled:opacity-50" disabled={pending} onClick={() => start(() => refreshData())}>
      {pending ? 'Refreshing…' : 'Refresh from Monday'}
    </button>
  );
}
