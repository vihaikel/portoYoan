import { HandLandmarker } from '@mediapipe/tasks-vision';
import { createDownloader } from './download.ts';
import type { Hand } from './landmarks.ts';

export type HandsReply =
  | { type: 'progress'; bytes: number }
  | { type: 'starting' }
  | { type: 'ready' }
  /** Gambarnya dikembalikan supaya bisa ditampilkan bersama titik tangannya. */
  | { type: 'hands'; hands: Hand[]; frame: ImageBitmap }
  | { type: 'failed'; failure: 'download' | 'model' };

/** Pesan pertama untuk memulai, selanjutnya satu gambar kamera per pesan. */
export type HandsRequest = { maxHands: number } | { frame: ImageBitmap; time: number };

const scope = self as unknown as {
  postMessage(reply: HandsReply, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent<HandsRequest>) => void) | null;
  fetch: typeof fetch;
};

// MediaPipe mengirim data pemakaian ke Google. Worker ini hanya boleh menghubungi situsnya sendiri.
const originalFetch = scope.fetch.bind(scope);
scope.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input, self.location.href);
  return url.origin === self.location.origin
    ? originalFetch(input, init)
    : Promise.reject(new TypeError(`Diblokir: ${url.origin}`));
};

async function start(maxHands: number): Promise<HandLandmarker> {
  const download = createDownloader((bytes) => scope.postMessage({ type: 'progress', bytes }));
  const [loader, engine, model] = await Promise.all([
    download(new URL('@mediapipe/tasks-vision/vision_wasm_internal.js', import.meta.url)),
    download(new URL('@mediapipe/tasks-vision/vision_wasm_internal.wasm', import.meta.url)),
    download('/model/hand_landmarker.task'),
  ]).catch((cause) => {
    throw new Error('download', { cause });
  });
  scope.postMessage({ type: 'starting' });
  const files = {
    wasmLoaderPath: URL.createObjectURL(new Blob([loader], { type: 'text/javascript' })),
    wasmBinaryPath: URL.createObjectURL(new Blob([engine], { type: 'application/wasm' })),
  };
  const create = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: new Uint8Array(model.slice(0)), delegate },
      runningMode: 'VIDEO',
      numHands: maxHands,
    });
  return create('GPU').catch(() => create('CPU'));
}

let detector: HandLandmarker | null = null;

scope.onmessage = async ({ data }) => {
  try {
    if ('maxHands' in data) {
      detector = await start(data.maxHands);
      // Gambar pertama bisa butuh beberapa detik, jadi dihitung sebelum kameranya dipakai.
      detector.detectForVideo(new ImageData(640, 480), 0);
      scope.postMessage({ type: 'ready' });
    } else if (detector) {
      const { frame, time } = data;
      const { landmarks } = detector.detectForVideo(frame, time);
      const hands = landmarks.map((hand) => hand.map(({ x, y, z }) => ({ x, y, z })));
      scope.postMessage({ type: 'hands', hands, frame }, [frame]);
    }
  } catch (error) {
    const isDownload = error instanceof Error && error.message === 'download';
    scope.postMessage({ type: 'failed', failure: isDownload ? 'download' : 'model' });
  }
};
