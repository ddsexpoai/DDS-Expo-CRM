'use client';

import { useEffect, useState } from 'react';

type VersionInfo = {
  commit: string;
  deployedAt: string;
};

export default function AppVersion() {
  const [version, setVersion] = useState<VersionInfo | null>(null);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        const response = await fetch('/api/app-version', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as VersionInfo;
        if (active) setVersion(data);
      } catch {
        // The CRM remains usable if this informational endpoint is unavailable.
      }
    };

    void refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!version) return null;

  return (
    <div
      title={`Deployment: ${version.deployedAt}`}
      className="fixed bottom-2 right-2 z-[100] rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-[10px] text-slate-500 shadow-sm backdrop-blur"
    >
      CRM · {version.commit}
    </div>
  );
}
