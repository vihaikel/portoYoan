import * as ort from 'onnxruntime-web/wasm';
import { INPUT_SIZE, decode, fitSize, letterbox } from './detect.ts';
import type { Detection } from './detect.ts';

export type Failure = 'download' | 'model' | 'photo';
export type Reply =
  | { type: 'progress'; bytes: number }
  | { type: 'working' }
  | { type: 'found'; photo: string; width: number; height: number; detections: Detection[] }
  | { type: 'failed'; photo: string; failure: Failure };

/** Hanya bagian worker yang dipakai di sini, karena tipe DOM dan tipe worker tidak bisa dimuat bersamaan. */
const scope = self as unknown as {
  postMessage(reply: Reply): void;
  onmessage: ((event: MessageEvent<string>) => void) | null;
};

class Failed extends Error {
  failure: Failure;
  constructor(failure: Failure, cause: unknown) {
    super(failure, { cause });
    this.failure = failure;
  }
}

const during = <T>(failure: Failure, work: Promise<T>): Promise<T> =>
  work.catch((cause) => {
    throw new Failed(failure, cause);
  });

let bytes = 0;

async function download(url: string | URL): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      scope.postMessage({ type: 'progress', bytes });
      controller.enqueue(chunk);
    },
  });
  return new Response(response.body.pipeThrough(counter)).arrayBuffer();
}

async function start(): Promise<ort.InferenceSession> {
  const [runtime, model] = await during(
    'download',
    Promise.all([
      download(new URL('onnxruntime-web/ort-wasm-simd-threaded.wasm', import.meta.url)),
      download('/model/yolov8n.onnx'),
    ]),
  );
  scope.postMessage({ type: 'working' });
  ort.env.wasm.wasmBinary = runtime;
  // Lebih dari satu hanya bisa di situs dengan header isolasi khusus.
  ort.env.wasm.numThreads = 1;
  return during('model', ort.InferenceSession.create(new Uint8Array(model)));
}

async function read(photo: string) {
  const bitmap = await createImageBitmap(await (await fetch(photo)).blob());
  const { width, height } = fitSize(bitmap.width, bitmap.height);
  const context = new OffscreenCanvas(width, height).getContext('2d');
  if (!context) throw new Error('Kanvas tidak tersedia');
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return { width, height, pixels: context.getImageData(0, 0, width, height).data };
}

let session: Promise<ort.InferenceSession> | null = null;

async function detect(photo: string): Promise<Reply> {
  const model = await (session ??= start());
  scope.postMessage({ type: 'working' });
  const { width, height, pixels } = await during('photo', read(photo));
  const input = new ort.Tensor('float32', letterbox(pixels, width, height), [1, 3, INPUT_SIZE, INPUT_SIZE]);
  const { output0 } = await during('model', model.run({ images: input }));
  return { type: 'found', photo, width, height, detections: decode(output0.data as Float32Array, width, height) };
}

// Satu per satu, karena model tidak bisa menghitung dua gambar sekaligus.
let queue = Promise.resolve();
scope.onmessage = ({ data: photo }) => {
  queue = queue.then(async () => {
    try {
      scope.postMessage(await detect(photo));
    } catch (error) {
      scope.postMessage({ type: 'failed', photo, failure: error instanceof Failed ? error.failure : 'model' });
    }
  });
};
