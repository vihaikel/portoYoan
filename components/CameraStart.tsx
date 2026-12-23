import type { useHands } from '../lib/useHands.ts';
import { HANDS_BYTES } from '../lib/useHands.ts';
import { DownloadProgress, megabytes } from './DownloadProgress.tsx';

type Camera = ReturnType<typeof useHands>;

export const isPreparing = ({ state }: Camera) =>
  state.step === 'asking' || state.step === 'downloading' || state.step === 'starting';

/** Pilihan main dengan atau tanpa kamera, lalu kemajuan persiapannya. */
export function CameraStart({ camera, onPlay }: { camera: Camera; onPlay: () => void }) {
  const { state } = camera;
  if (isPreparing(camera)) {
    return (
      <div className="tally">
        <b role="status">
          {state.step === 'asking' ? 'Menunggu izin kamera...' : state.step === 'downloading' ? 'Mengunduh pembaca tangan...' : 'Menyiapkan pembaca tangan...'}
        </b>
        {state.step === 'downloading' && <DownloadProgress bytes={state.bytes} total={HANDS_BYTES} />}
        <div className="actions">
          <button type="button" className="btn" onClick={camera.stop}>
            Batal
          </button>
        </div>
      </div>
    );
  }
  return (
    <>
      {state.step === 'failed' && <p role="alert">{`${state.message} Anda juga bisa main tanpa kamera.`}</p>}
      <div className="actions">
        <button
          type="button"
          className="btn btn-main"
          data-first
          onClick={(e) => {
            // Tombol ini hilang setelah ditekan, jadi fokusnya dipindah dulu.
            e.currentTarget.closest<HTMLElement>('[role="tabpanel"]')?.focus({ preventScroll: true });
            camera.start();
          }}
        >
          {`Nyalakan kamera (unduh ${megabytes(HANDS_BYTES)} MB)`}
        </button>
        <button type="button" className="btn" onClick={onPlay}>
          Main tanpa kamera
        </button>
      </div>
    </>
  );
}

export function CameraPrivacy() {
  return (
    <p className="dim">
      Kamera baru menyala setelah tombolnya ditekan, dan mati saat tab ini ditutup. Gambarnya diproses di perangkat ini, tidak
      dikirim atau disimpan.
    </p>
  );
}
