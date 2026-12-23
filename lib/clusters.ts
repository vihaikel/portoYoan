import type { Point, Size } from './windows.ts';

export type ClusterPoint = {
  cluster: 0 | 1 | 2 | 3;
  start: Point;
  end: Point;
  delay: number;
  phase: number;
};

const TURN = Math.PI * 2;
const GRID = 4;
const SWAY = 6;

const WIDE = { at: [[0.12, 0.2], [0.88, 0.22], [0.13, 0.82], [0.87, 0.8]], count: 30, radius: 0.13 };
const NARROW = { at: [[0.2, 0.09], [0.78, 0.12], [0.22, 0.88], [0.8, 0.9]], count: 15, radius: 0.11 };

export const snap = (v: number) => Math.round(v / GRID) * GRID;

export function createClusters(area: Size, random: () => number): { centers: Point[]; points: ClusterPoint[] } {
  const { at, count, radius } = area.w > 720 ? WIDE : NARROW;
  const reach = Math.min(area.w, area.h) * radius;
  const centers = at.map(([x, y]) => ({ x: x * area.w, y: y * area.h }));
  const points = centers.flatMap((center, cluster) =>
    Array.from({ length: count }, (): ClusterPoint => {
      const angle = random() * TURN;
      const distance = Math.sqrt(random()) * reach;
      return {
        cluster: cluster as ClusterPoint['cluster'],
        start: { x: random() * area.w, y: random() * area.h },
        end: { x: center.x + Math.cos(angle) * distance, y: center.y + Math.sin(angle) * distance },
        delay: random() * 0.35,
        phase: random() * TURN,
      };
    }),
  );
  return { centers, points };
}

export function pointAt(p: ClusterPoint, progress: number, seconds: number): Point & { joined: boolean } {
  const v = Math.max(0, Math.min(1, (progress - p.delay) / 0.6));
  const eased = v * v * (3 - 2 * v);
  return {
    x: snap(p.start.x + (p.end.x - p.start.x) * eased + Math.sin(seconds * 0.9 + p.phase) * SWAY),
    y: snap(p.start.y + (p.end.y - p.start.y) * eased + Math.cos(seconds * 0.7 + p.phase) * SWAY),
    joined: eased >= 0.9,
  };
}
