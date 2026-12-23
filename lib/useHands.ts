import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { HandsReply, HandsRequest } from './hands.worker.ts';
import { takeTurn } from './heavy.ts';
import type { Hand } from './landmarks.ts';

/** Pemuat mesin, mesin, dan model tangan. */
export const HANDS_BYTES = 345_233 + 13_793_926 + 7_819_105;

export type HandsState =
  | { step: 'off' | 'asking' | 'starting' | 'on' }
  | { step: 'downloading'; bytes: number }
  | { step: 'failed'; message: string };

const FAILURES = {
  download: 'Gagal mengunduh pembaca tangan. Periksa koneksi internet Anda, lalu coba lagi.',
  model: 'Pembaca tangan tidak bisa berjalan di browser ini. Coba dengan Chrome, Edge, Firefox, atau Safari versi terbaru.',
  lost: 'Kamera terputus. Nyalakan lagi untuk melanjutkan.',
};

function cameraMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser, lalu coba lagi.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Kamera tidak ditemukan di perangkat ini.';
  if (name === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.';
  return 'Kamera tidak bisa dibuka di browser ini.';
}

/**
 * Menyalakan kamera dan membaca tangan di worker. Kamera mati saat stop dipanggil, saat komponennya ditutup,
 * atau saat prototype berat lain dimulai.
 */
export function useHands(
  video: RefObject<HTMLVideoElement | null>,
  /** frame adalah gambar yang dibaca. Setelah fungsi ini selesai, gambarnya dibuang. */
  onHands: (hands: Hand[], frame: ImageBitmap) => void,
  maxHands = 2,
) {
  const [state, setState] = useState<HandsState>({ step: 'off' });
  const run = useRef<AbortController | null>(null);
  const latest = useRef(onHands);
  useEffect(() => {
    latest.current = onHands;
  });

  useEffect(() => () => run.current?.abort(), []);

  function stop() {
    if (!run.current) return;
    run.current.abort();
    run.current = null;
    setState({ step: 'off' });
  }

  async function start() {
    run.current?.abort();
    const mine = new AbortController();
    const { signal } = mine;
    run.current = mine;
    takeTurn(() => run.current === mine && stop());
    const fail = (message: string) => {
      if (signal.aborted) return;
      mine.abort();
      setState({ step: 'failed', message });
    };

    setState({ step: 'asking' });
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
    } catch (error) {
      return fail(cameraMessage(error));
    }
    const release = () => stream.getTracks().forEach((track) => track.stop());
    // Ditutup selagi browser masih menanyakan izin.
    if (signal.aborted) return release();
    signal.addEventListener('abort', release);
    stream.getVideoTracks()[0].addEventListener('ended', () => fail(FAILURES.lost));

    const screen = video.current;
    if (!screen) return stop();
    screen.srcObject = stream;
    signal.addEventListener('abort', () => (screen.srcObject = null));
    // Elemen videonya juga autoPlay, jadi penolakan di sini tidak perlu ditangani.
    screen.play().catch(() => {});

    setState({ step: 'downloading', bytes: 0 });
    // Bukan worker modul, karena MediaPipe memuat mesinnya dengan importScripts.
    const worker = new Worker(new URL('./hands.worker.ts', import.meta.url));
    signal.addEventListener('abort', () => worker.terminate());
    const send = (request: HandsRequest) => worker.postMessage(request, 'frame' in request ? [request.frame] : []);

    let busy = false;
    let lastFrame = -1;
    const look = async () => {
      if (signal.aborted) return;
      requestAnimationFrame(look);
      if (busy || screen.readyState < 2 || screen.currentTime === lastFrame) return;
      busy = true;
      lastFrame = screen.currentTime;
      try {
        const frame = await createImageBitmap(screen);
        if (signal.aborted) frame.close();
        else send({ frame, time: performance.now() });
      } catch {
        busy = false;
      }
    };

    worker.onmessage = ({ data }: MessageEvent<HandsReply>) => {
      if (signal.aborted) return;
      if (data.type === 'progress') setState({ step: 'downloading', bytes: data.bytes });
      else if (data.type === 'starting') setState({ step: 'starting' });
      else if (data.type === 'failed') fail(FAILURES[data.failure]);
      else if (data.type === 'ready') {
        setState({ step: 'on' });
        look();
      } else {
        busy = false;
        latest.current(data.hands, data.frame);
        data.frame.close();
      }
    };
    worker.onerror = () => fail(FAILURES.download);
    send({ maxHands });
  }

  return { state, start, stop };
}
