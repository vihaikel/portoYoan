import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan, Yoan Fandi Effendi' };

export default function NotFound() {
  return (
    <main className="lost">
      <h1>Halaman tidak ditemukan</h1>
      <p>Alamatnya mungkin salah ketik atau sudah berubah.</p>
      {/* Tautan biasa, supaya layar utama dimuat dari awal. */}
      <a className="btn btn-main" href="/">
        Buka layar utama
      </a>
    </main>
  );
}
