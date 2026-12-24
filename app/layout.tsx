import { Analytics } from '@vercel/analytics/next';
import type { Metadata, Viewport } from 'next';
import { DotGothic16, Sometype_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { InlineScript } from '../components/InlineScript.tsx';
import { PROFILE } from '../content/profile.ts';
import { BOOT_SCRIPT } from '../lib/boot.ts';
import { siteUrl } from '../lib/site.ts';
import './globals.css';

const head = DotGothic16({ weight: '400', subsets: ['latin'], variable: '--head' });
const body = Sometype_Mono({ subsets: ['latin'], variable: '--body' });

export const metadata: Metadata = {
  metadataBase: siteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL),
  title: 'Yoan Fandi Effendi, portofolio machine learning dan AI',
  description: PROFILE.tagline,
  // Judul, keterangan, dan gambarnya (opengraph-image.png) diisi Next.js.
  openGraph: { type: 'website', locale: 'id_ID', siteName: PROFILE.name, url: '/' },
};

export const viewport: Viewport = { themeColor: '#101011' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <InlineScript html={BOOT_SCRIPT} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
