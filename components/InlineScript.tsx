'use client';

/** Dijalankan browser dari HTML awal. Jenisnya diganti di sisi klien supaya React tidak memperingatkan. */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
