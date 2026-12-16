'use client';

import { useEffect } from 'react';

export default function RegisterSW() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // Deliberately do not cache CRM pages, API responses, or authenticated data.
    // This keeps the online-only CRM aligned with the latest Vercel deployment.
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error) => {
      console.error('DDS CRM service worker registration failed:', error);
    });
  }, []);

  return null;
}
