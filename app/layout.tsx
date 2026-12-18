import type { Metadata, Viewport } from 'next';
// Fonts are bundled with the app (no download from Google Fonts at build time)
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import RegisterSW from '@/components/register-sw';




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
    <html lang="en">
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
