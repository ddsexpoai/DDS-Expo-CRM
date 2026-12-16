import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import RegisterSW from '@/components/register-sw';

const displayFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const bodyFont = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DDS Expo CRM',
  description: 'Projects, work and accounts for DDS Expo, connected to the DDS CRM in monday.com.',
  openGraph: {
    title: 'DDS Expo CRM',
    description: 'Projects, work and accounts for DDS Expo, connected to the DDS CRM in monday.com.',
    type: 'website',
  },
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
  themeColor: '#1d4ed8',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable}`}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#f5f8ff] font-sans text-[#0f1d38] antialiased selection:bg-brand-100 selection:text-brand-800"
      >
        <RegisterSW />
        {children}
      </body>
    </html>
  );
}
