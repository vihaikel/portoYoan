'use client';

import { useEffect, useRef } from 'react';
import { SEGMENTS } from '../lib/boot.ts';
import { createClusters, pointAt, snap } from '../lib/clusters.ts';
import type { ClusterPoint } from '../lib/clusters.ts';

const FRAME_MS = 40;
const CHASE_PER_SECOND = 3;
const QUIET_MARGIN = 12;
const QUIET_ALPHA = 0.2;

/** Kotak-kotak pembentuk tiap lambang: [x, y, lebar, tinggi] dari titiknya. */
const LOOSE = [[0, 0, 4, 4]] as const;
const SHAPES = [
  [[-2, -2, 8, 8]],
  [[-4, 0, 12, 4], [0, -4, 4, 4], [0, 4, 4, 4]],
  [[-4, -4, 12, 2], [-4, 6, 12, 2], [-4, -2, 2, 8], [6, -2, 2, 8]],
  [[-4, -4, 4, 4], [4, -4, 4, 4], [0, 0, 4, 4], [-4, 4, 4, 4], [4, 4, 4, 4]],
] as const;
const CENTER = [[-10, -2, 24, 4], [0, -12, 4, 24]] as const;

/** Titik acak yang mengelompok seiring bar terisi. */
export function ClusterBackground({ filled }: { filled: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const goal = useRef(0);

  useEffect(() => {
    goal.current = filled / SEGMENTS;
  }, [filled]);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const text = canvas.parentElement?.querySelector('.boot-body');
    const styles = getComputedStyle(canvas);
    const gray = styles.getPropertyValue('--fall');
    const accent = styles.getPropertyValue('--acc');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let clusters = createClusters({ w: 0, h: 0 }, Math.random);
    let progress = calm ? 1 : 0;
    let seconds = 0;

    const draw = () => {
      const quiet = text?.getBoundingClientRect();
      const box = (x: number, y: number, w: number, h: number, color: string) => {
        const behindText =
          quiet &&
          x + w > quiet.left - QUIET_MARGIN && x < quiet.right + QUIET_MARGIN &&
          y + h > quiet.top - QUIET_MARGIN && y < quiet.bottom + QUIET_MARGIN;
        context.globalAlpha = behindText ? QUIET_ALPHA : 1;
        context.fillStyle = color;
        context.fillRect(x, y, w, h);
      };
      const shapeOf = (p: ClusterPoint, joined: boolean) => (joined ? SHAPES[p.cluster] : LOOSE);

      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of clusters.points) {
        const at = pointAt(p, progress, seconds);
        for (const [x, y, w, h] of shapeOf(p, at.joined)) box(at.x + x, at.y + y, w, h, gray);
      }
      if (progress <= 0.93) return;
      for (const c of clusters.centers) {
        for (const [x, y, w, h] of CENTER) box(snap(c.x) + x, snap(c.y) + y, w, h, accent);
      }
    };

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      // Bilah alamat HP sering mengubah tinggi. Hanya perubahan lebar yang membuat titik baru.
      if (w !== canvas.width) clusters = createClusters({ w, h }, Math.random);
      canvas.width = w;
      canvas.height = h;
      draw();
    };
    canvas.width = 0;
    fit();
    window.addEventListener('resize', fit);

    let request = 0;
    let last = performance.now();
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const elapsed = now - last;
      if (elapsed < FRAME_MS) return;
      last = now;
      seconds += elapsed / 1000;
      progress += (goal.current - progress) * (1 - Math.exp((-elapsed / 1000) * CHASE_PER_SECOND));
      draw();
    };
    if (!calm) request = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener('resize', fit);
    };
  }, []);

  return <canvas ref={ref} className="boot-background" aria-hidden="true" />;
}
