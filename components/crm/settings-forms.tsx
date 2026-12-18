'use client';

import { useActionState } from 'react';
import { KeepForm, Notice, Submit } from '@/components/form-bits';
import { connectLiveUpdates, disconnectLiveUpdates, sendTestEmail } from '@/lib/ops';

export function TestEmailButton({ ready }: { ready: boolean }) {
  const [state, action] = useActionState(sendTestEmail, null);
  return (
    <KeepForm action={() => action()} className="space-y-2">
      <Submit className="btn-primary" pendingText="Sending…">{ready ? 'Send today’s reminder email now' : 'Try sending (settings missing)'}</Submit>
      <Notice state={state} />
    </KeepForm>
  );
}

export function LiveUpdateButtons({ connected }: { connected: boolean }) {
  const [a, connect] = useActionState(connectLiveUpdates, null);
  const [b, disconnect] = useActionState(disconnectLiveUpdates, null);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <KeepForm action={() => connect()}>
          <Submit className="btn-primary" pendingText="Connecting…">{connected ? 'Re-check and connect missing' : 'Connect live updates'}</Submit>
        </KeepForm>
        {connected && (
          <KeepForm action={() => disconnect()}>
            <Submit className="btn-ghost" pendingText="Removing…">Disconnect</Submit>
          </KeepForm>
        )}
      </div>
      <Notice state={a} />
      <Notice state={b} />
    </div>
  );
}
