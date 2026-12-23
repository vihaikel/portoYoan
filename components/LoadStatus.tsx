import type { Loaded } from '../lib/useLoaded.ts';

/** Pesan saat memuat atau gagal. Isinya sendiri ditampilkan pemanggil setelah siap. */
export function LoadStatus({ loaded, what }: { loaded: Loaded<unknown>; what: string }) {
  if (loaded.state === 'ready') return null;
  if (loaded.state === 'loading') return <p className="dim" role="status">{`Memuat ${what}...`}</p>;
  return (
    <div className="load-failed" role="alert">
      <p>{`Gagal memuat ${what}. Periksa koneksi internet Anda, lalu coba lagi. Penjelasan proyeknya tetap ada di tab Deskripsi.`}</p>
      <button
        type="button"
        className="btn"
        onClick={(e) => {
          // Tombol ini hilang setelah ditekan, jadi fokusnya dipindah dulu.
          e.currentTarget.closest<HTMLElement>('[role="tabpanel"]')?.focus({ preventScroll: true });
          loaded.retry();
        }}
      >
        Coba lagi
      </button>
    </div>
  );
}
