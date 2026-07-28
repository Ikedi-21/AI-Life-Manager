import type { Metadata, Viewport } from 'next';
import { Inter, Fraunces, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

/* ── Grotesk body face: everything except titles and data readouts ── */
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

/* ── Slab-serif display face: logotype, page titles, date headers ONLY ── */
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  weight: ['400', '600', '700', '800'],
});

/* ── Monospace data face: scheduled times, durations, numeric readouts ── */
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'ALIM — Energy-Aware Daily Planner',
  description: 'Intelligent, energy-aware daily planner PWA powered by AI.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'ALIM',
  },
};

export const viewport: Viewport = {
  themeColor: '#1B2027',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} ${ibmPlexMono.variable} dark antialiased`}
    >
      <body className="bg-ink text-parchment min-h-screen flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
