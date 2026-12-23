import type { Metadata, Viewport } from 'next';
import { DotGothic16, Sometype_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const head = DotGothic16({ weight: '400', subsets: ['latin'], variable: '--head' });
const body = Sometype_Mono({ subsets: ['latin'], variable: '--body' });

export const metadata: Metadata = {
  title: 'Yoan Fandi Effendi, portofolio machine learning dan AI',
  description: 'Portofolio machine learning, AI, dan data. Sedang mencari magang.',
};

export const viewport: Viewport = { themeColor: '#101011' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
