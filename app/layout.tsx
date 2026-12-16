import type { Metadata, Viewport } from 'next';
import './globals.css';
import RegisterSW from '@/components/register-sw';
import AppVersion from '@/components/app-version';

export const metadata: Metadata = {
  title: 'DDS Expo · Work hub',
  description: 'Projects, work and accounts for DDS Expo, connected to the DDS CRM in monday.com',
  robots: { index: false, follow: false },
  applicationName: 'DDS Expo CRM',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'DDS Expo CRM',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#4f46e5',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <RegisterSW />
        <AppVersion />
        {children}
      </body>
    </html>
  );
}
