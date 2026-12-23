'use client';

import { useEffect, useRef } from 'react';
import { cloudAt, createScene, starLight } from '../lib/wallpaper.ts';

const PITCH = 8;
const FRAME_MS = 100;
/** Titik per detik. Awannya hanya bergeser pelan. */
const DRIFT = 0.5;
const SHADES = 24;

/** Dari titik redup di langit kosong sampai salju di puncak gunung. */
const COLORS = Array.from({ length: SHADES + 1 }, (_, i) => {
  const from = [38, 38, 41];
  const to = [122, 122, 132];
  return `rgb(${from.map((v, c) => Math.round(v + ((to[c] - v) * i) / SHADES)).join()})`;
});

/** Gambar latar dari titik-titik: gunung, bulan, bintang yang berkelip, dan awan tipis yang bergeser. */
export function Wallpaper({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const isPaused = useRef(paused);

  useEffect(() => {
    isPaused.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const still = document.createElement('canvas');
    const stillContext = still.getContext('2d');
    if (!stillContext) return;

    let cols = 0;
    let rows = 0;
    let scene = createScene(0, 0);
    let clouds = new Map<number, Float32Array>();
    let seconds = 0;

    const dot = (target: CanvasRenderingContext2D, col: number, row: number, light: number) => {
      const size = Math.round(1.5 + light * 3.3);
      const inset = Math.floor((PITCH - size) / 2);
      target.fillStyle = COLORS[Math.round(light * SHADES)];
      target.fillRect(col * PITCH + inset, row * PITCH + inset, size, size);
    };

    /** Satu kolom awan. Kolom yang sudah lewat dibuang. */
    const cloudColumn = (col: number) => {
      let column = clouds.get(col);
      if (!column) {
        column = Float32Array.from({ length: rows }, (_, row) => cloudAt(col, row, rows));
        clouds.set(col, column);
        clouds.delete(col - cols - 2);
      }
      return column;
    };

    const draw = () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.drawImage(still, 0, 0);
      const scale = canvas.width / canvas.clientWidth || 1;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      // Layar tegak hanya memuat sepotong langit, jadi mulai dari bagian yang berawan.
      const shift = (cols < rows ? rows * 0.6 : 0) + seconds * DRIFT;
      const whole = Math.floor(shift);
      const part = shift - whole;
      const lightOf = new Map(scene.stars.map((star) => [star.row * cols + star.col, starLight(star, seconds)]));
      for (let col = 0; col < cols; col++) {
        const here = cloudColumn(col + whole);
        const next = cloudColumn(col + whole + 1);
        for (let row = 0; row < rows; row++) {
          const at = row * cols + col;
          if (!scene.isSky[at]) break;
          const light = Math.max(here[row] + (next[row] - here[row]) * part, lightOf.get(at) ?? 0);
          if (light > 0.03 && light > scene.base[at]) dot(context, col, row, light);
        }
      }
    };

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      const scale = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio)));
      if (canvas.width === w * scale && canvas.height === h * scale) return;
      canvas.width = still.width = w * scale;
      canvas.height = still.height = h * scale;
      cols = Math.ceil(w / PITCH);
      rows = Math.ceil(h / PITCH);
      scene = createScene(cols, rows);
      clouds = new Map();
      stillContext.setTransform(scale, 0, 0, scale, 0, 0);
      stillContext.fillStyle = getComputedStyle(canvas).getPropertyValue('--desk');
      stillContext.fillRect(0, 0, w, h);
      scene.base.forEach((light, at) => dot(stillContext, at % cols, Math.floor(at / cols), light));
      draw();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let request = 0;
    let last = performance.now();
    const loop = (now: number) => {
      request = requestAnimationFrame(loop);
      const elapsed = now - last;
      if (elapsed < FRAME_MS) return;
      last = now;
      if (isPaused.current) return;
      // Tab yang lama tidak dilihat tidak membuat awannya melompat.
      seconds += Math.min(elapsed, FRAME_MS * 2) / 1000;
      draw();
    };
    if (!calm) request = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="wallpaper" aria-hidden="true" />;
}
