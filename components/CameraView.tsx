import type { RefObject } from 'react';
import { BONES } from '../lib/landmarks.ts';
import type { Hand } from '../lib/landmarks.ts';

/** Kamera seperti cermin. Titik tangan digambar di kanvas di atasnya dengan drawHands. */
export function CameraView({ video, overlay, shown }: {
  video: RefObject<HTMLVideoElement | null>;
  overlay: RefObject<HTMLCanvasElement | null>;
  shown: boolean;
}) {
  return (
    <div className="camera" hidden={!shown}>
      <video ref={video} width={640} height={480} autoPlay muted playsInline aria-label="Kamera Anda" />
      <canvas ref={overlay} aria-hidden="true" />
    </div>
  );
}

export function drawHands(canvas: HTMLCanvasElement | null, video: HTMLVideoElement | null, hands: readonly Hand[]) {
  const context = canvas?.getContext('2d');
  if (!canvas || !video || !context) return;
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  const colors = getComputedStyle(canvas);
  const [light, dark] = [colors.getPropertyValue('--text'), colors.getPropertyValue('--desk')];
  context.strokeStyle = light;
  context.lineWidth = 3;
  for (const hand of hands) {
    context.beginPath();
    for (const [from, to] of BONES) {
      context.moveTo(hand[from].x * width, hand[from].y * height);
      context.lineTo(hand[to].x * width, hand[to].y * height);
    }
    context.stroke();
    for (const point of hand) {
      const [x, y] = [Math.round(point.x * width), Math.round(point.y * height)];
      context.fillStyle = dark;
      context.fillRect(x - 6, y - 6, 12, 12);
      context.fillStyle = light;
      context.fillRect(x - 4, y - 4, 8, 8);
    }
  }
}
