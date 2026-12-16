'use client';

import { createContext, useContext, useTransition, type FormHTMLAttributes, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import type { ActionResult } from '@/lib/types';

const PendingCtx = createContext<boolean | null>(null);

/**
 * A form that sends its fields to a server action without clearing them,
 * so nothing typed is lost when Monday refuses or a field needs fixing.
 */
export function KeepForm({ action, children, ...rest }: { action: (fd: FormData) => void; children: ReactNode } & Omit<FormHTMLAttributes<HTMLFormElement>, 'action' | 'onSubmit'>) {
  const [pending, start] = useTransition();
  return (
    <PendingCtx.Provider value={pending}>
      <form
        {...rest}
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
          const fd = new FormData(e.currentTarget, submitter ?? undefined);
          start(() => action(fd));
        }}
      >
        {children}
      </form>
    </PendingCtx.Provider>
  );
}

export function Submit({ children, className = 'btn-primary', name, value, pendingText = 'Saving…' }: { children: ReactNode; className?: string; name?: string; value?: string; pendingText?: string }) {
  const ctx = useContext(PendingCtx);
  const { pending: formPending } = useFormStatus();
  const pending = ctx ?? formPending;
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value}>
      {pending ? pendingText : children}
    </button>
  );
}

export function Notice({ state }: { state: ActionResult | null }) {
  if (!state?.message) return null;
  return (
    <p role="status" className={`rounded-lg px-3 py-2 text-sm ${state.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
      {state.message}
    </p>
  );
}
