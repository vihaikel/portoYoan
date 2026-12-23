'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { pupilOffset } from '../lib/boot.ts';
import type { Point } from '../lib/windows.ts';

/** Bentuk mata 16x14 kotak: [baris, kolom awal, lebar]. */
const EYE = [
  [0, 4, 8], [1, 2, 12], [2, 1, 14], [3, 0, 16], [4, 0, 16], [5, 0, 16], [6, 0, 16],
  [7, 0, 16], [8, 0, 16], [9, 0, 16], [10, 0, 16], [11, 1, 14], [12, 2, 12], [13, 4, 8],
] as const;
const EYE_LEFT = [0, 20] as const;
const VIEW_WIDTH = 36;
const BLINK_MS = 130;

const STRAIGHT = EYE_LEFT.map(() => ({ dx: 0, dy: 0 }));

/** target dalam koordinat layar. Kosong berarti menatap lurus. */
export function Eyes({ target, calm }: { target: Point | null; calm: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [pupils, setPupils] = useState(STRAIGHT);
  const [shut, setShut] = useState(false);

  useLayoutEffect(() => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const unit = box.width / VIEW_WIDTH;
    setPupils(
      EYE_LEFT.map((x) =>
        pupilOffset({ x: box.left + (x + 8) * unit, y: box.top + 7 * unit }, calm ? null : target, box.width),
      ),
    );
  }, [target, calm]);

  useEffect(() => {
    if (calm) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => {
        setShut(true);
        timer = window.setTimeout(() => {
          setShut(false);
          wait();
        }, BLINK_MS);
      }, 2600 + Math.random() * 1800);
    };
    wait();
    return () => window.clearTimeout(timer);
  }, [calm]);

  return (
    <svg ref={ref} className="eyes" viewBox={`0 0 ${VIEW_WIDTH} 14`} aria-hidden="true">
      {EYE_LEFT.map((x, i) =>
        shut ? (
          <rect key={x} x={x} y="7" width="16" height="2" fill="var(--text)" />
        ) : (
          <g key={x}>
            {EYE.map(([row, start, width]) => (
              <rect key={row} x={x + start} y={row} width={width} height="1" fill="var(--text)" />
            ))}
            <g transform={`translate(${x + 5 + pupils[i].dx} ${4 + pupils[i].dy})`}>
              <rect width="6" height="6" fill="var(--desk)" />
              <rect x="1" y="1" width="2" height="2" fill="var(--text)" />
            </g>
          </g>
        ),
      )}
    </svg>
  );
}
