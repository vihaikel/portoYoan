'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { clampDrag, placeWindow, windowTitle } from '../lib/windows.ts';
import type { Point, Size, WindowId, WindowItem } from '../lib/windows.ts';

const OPEN_MS = 160;

export const isPhone = () => window.matchMedia('(max-width: 720px)').matches;

export const windowDomId = (id: WindowId) => `jendela-${id.replace('/', '-')}`;

const areaOf = (el: HTMLElement): Size => {
  const desk = el.offsetParent ?? document.documentElement;
  return { w: desk.clientWidth, h: desk.clientHeight };
};

type Props = {
  item: WindowItem;
  order: number;
  isTop: boolean;
  /** Letak tombol pembuka, untuk animasi garis saat jendela dibuka. */
  openFrom: DOMRect | null;
  onClose: (id: WindowId) => void;
  onFocus: (id: WindowId) => void;
  onMove: (id: WindowId, pos: Point) => void;
  /** Isi jendela berubah ukuran. */
  onResized: (id: WindowId) => void;
  children: ReactNode;
};

export function Window({ item, order, isTop, openFrom, onClose, onFocus, onMove, onResized, children }: Props) {
  const { id, pos, slot } = item;
  const ref = useRef<HTMLElement>(null);
  const grab = useRef<Point | null>(null);
  const revealed = useRef(false);
  const placed = pos !== null;
  const title = windowTitle(id);
  const domId = windowDomId(id);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || pos || isPhone()) return;
    onMove(id, placeWindow({ w: el.offsetWidth, h: el.offsetHeight }, areaOf(el), slot));
  }, [id, pos, slot, onMove]);

  // Menunggu letaknya ditetapkan, supaya garisnya membesar ke tempat yang benar.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || revealed.current || (!placed && !isPhone())) return;
    if (!openFrom || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      revealed.current = true;
      return;
    }
    const to = el.getBoundingClientRect();
    const wire = document.createElement('div');
    wire.className = 'wire';
    document.body.append(wire);
    const box = (r: DOMRect) => ({
      left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    });
    const hidden = el.animate({ opacity: [0, 0] }, OPEN_MS);
    wire.animate([box(openFrom), box(to)], OPEN_MS).onfinish = () => {
      revealed.current = true;
      wire.remove();
    };
    return () => {
      hidden.cancel();
      wire.remove();
    };
    // Hanya sekali, saat jendela pertama kali mendapat tempat.
  }, [placed]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => onResized(id));
    observer.observe(el);
    return () => observer.disconnect();
  }, [id, onResized]);

  const startDrag = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || e.button !== 0 || isPhone() || (e.target as Element).closest('button')) return;
    grab.current = { x: e.clientX - el.offsetLeft, y: e.clientY - el.offsetTop };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || !grab.current) return;
    onMove(id, clampDrag({ x: e.clientX - grab.current.x, y: e.clientY - grab.current.y }, areaOf(el)));
  };
  const endDrag = () => {
    grab.current = null;
  };

  return (
    <section
      ref={ref}
      id={domId}
      className={`win${isTop ? ' top' : ''}${id.startsWith('proyek/') ? ' wide' : ''}`}
      style={{ zIndex: order + 1, ...(pos && { left: pos.x, top: pos.y }) }}
      role="dialog"
      aria-labelledby={`${domId}-judul`}
      tabIndex={-1}
      onPointerDown={() => onFocus(id)}
      onFocus={() => onFocus(id)}
    >
      <header
        className="win-bar"
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <b id={`${domId}-judul`}>{title}</b>
        <button type="button" aria-label={`Tutup ${title}`} onClick={() => onClose(id)}>
          x
        </button>
      </header>
      <div className="win-body">{children}</div>
    </section>
  );
}
