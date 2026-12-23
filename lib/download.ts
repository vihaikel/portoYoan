/** Mengunduh beberapa berkas sambil melaporkan jumlah byte yang sudah masuk dari semuanya. */
export function createDownloader(onProgress: (bytes: number) => void) {
  let bytes = 0;
  return async (url: string | URL): Promise<ArrayBuffer> => {
    const response = await fetch(url);
    if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`);
    const counter = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.byteLength;
        onProgress(bytes);
        controller.enqueue(chunk);
      },
    });
    return new Response(response.body.pipeThrough(counter)).arrayBuffer();
  };
}
