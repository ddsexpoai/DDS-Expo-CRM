'use client';

import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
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
      {pending && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />}
      <span>{pending ? pendingText : children}</span>
    </button>
  );
}

export function Notice({ state }: { state: ActionResult | null }) {
  if (!state?.message) return null;
  return (
    <p
      role="status"
      className={`animate-enter flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
        state.ok
          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-800'
          : 'border-red-200 bg-red-50/80 text-red-700'
      }`}
    >
      {state.ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      )}
      <span>{state.message}</span>
    </p>
  );
}
