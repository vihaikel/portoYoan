'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FOLDERS } from '../content/projects.ts';
import { parseHash, toHash } from '../lib/address.ts';
import {
  INITIAL_WINDOWS, clampDrag, closeWindow, movePosition, openWindow, topWindow,
} from '../lib/windows.ts';
import type { Point, WindowId, WindowsState } from '../lib/windows.ts';
import { About } from './About.tsx';
import { Contact } from './Contact.tsx';
import { FolderIcon } from './FolderIcon.tsx';
import { Taskbar } from './Taskbar.tsx';
import { Window, isPhone, windowDomId } from './Window.tsx';

/** Yang harus menerima fokus setelah jendela dibuka atau ditutup. */
type FocusRequest = { open: WindowId } | { closedBy: HTMLElement | null };

function setAddress(id: WindowId | null, how: 'push' | 'replace') {
  const url = id ? toHash(id) : window.location.pathname + window.location.search;
  if (how === 'push') window.history.pushState(null, '', url);
  else window.history.replaceState(null, '', url);
}

function content(id: WindowId, open: (id: WindowId) => void): ReactNode {
  if (id === 'tentang') return <About onOpen={open} />;
  if (id === 'kontak') return <Contact />;
  return <p className="dim">Isi jendela ini dibuat di tahap 2.</p>;
}

export function Desktop() {
  const [windows, setWindows] = useState<WindowsState>(INITIAL_WINDOWS);
  const [origin, setOrigin] = useState<{ id: WindowId; rect: DOMRect } | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const current = useRef(windows);
  const openers = useRef(new Map<WindowId, HTMLElement>());
  const desk = useRef<HTMLElement>(null);

  const update = useCallback((next: WindowsState) => {
    current.current = next;
    setWindows(next);
  }, []);

  const open = useCallback(
    (id: WindowId) => {
      const isNew = !current.current.items.some((w) => w.id === id);
      const opener = document.activeElement;
      if (opener instanceof HTMLElement && opener !== document.body) {
        openers.current.set(id, opener);
        if (isNew) setOrigin({ id, rect: opener.getBoundingClientRect() });
      }
      if (topWindow(current.current) !== id) setAddress(id, 'push');
      update(openWindow(current.current, id));
      setFocusRequest({ open: id });
    },
    [update],
  );

  const close = useCallback(
    (id: WindowId) => {
      update(closeWindow(current.current, id));
      setAddress(topWindow(current.current), 'replace');
      setFocusRequest({ closedBy: openers.current.get(id) ?? null });
      openers.current.delete(id);
    },
    [update],
  );

  const raise = useCallback(
    (id: WindowId) => {
      if (topWindow(current.current) === id) return;
      update(openWindow(current.current, id));
      setAddress(id, 'replace');
    },
    [update],
  );

  const move = useCallback(
    (id: WindowId, pos: Point) => update(movePosition(current.current, id, pos)),
    [update],
  );

  useLayoutEffect(() => {
    if (!focusRequest) return;
    const top = topWindow(current.current);
    const topElement = top && document.getElementById(windowDomId(top));
    if ('open' in focusRequest) {
      topElement?.focus({ preventScroll: true });
      if (isPhone()) topElement?.scrollIntoView({ block: 'start' });
      return;
    }
    const opener = focusRequest.closedBy;
    const home = opener?.closest('.win') ?? null;
    const usable = opener?.isConnected && opener.getClientRects().length > 0 && (!home || home === topElement);
    const target = usable ? opener : (topElement ?? desk.current?.querySelector('button'));
    target?.focus({ preventScroll: true });
  }, [focusRequest]);

  useEffect(() => {
    const followAddress = () => {
      const { hash } = window.location;
      const address = parseHash(hash);
      if (!address && hash.length > 1) setAddress('tentang', 'replace');
      update(openWindow(current.current, address?.id ?? 'tentang'));
    };
    const onKey = (e: KeyboardEvent) => {
      const top = topWindow(current.current);
      if (e.key === 'Escape' && top) close(top);
    };
    const onResize = () => {
      const el = desk.current;
      if (!el || isPhone()) return;
      const area = { w: el.clientWidth, h: el.clientHeight };
      const { items } = current.current;
      update({ ...current.current, items: items.map((w) => (w.pos ? { ...w, pos: clampDrag(w.pos, area) } : w)) });
    };
    if (window.location.hash) followAddress();
    window.addEventListener('popstate', followAddress);
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('popstate', followAddress);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
    };
  }, [close, update]);

  // Urutan di halaman tetap, hanya z-index yang berubah. Memindahkan elemen saat ditekan bisa membatalkan klik.
  const stable = [...windows.items].sort((a, b) => a.slot - b.slot);

  return (
    <>
      <main id="desk" className="desk" ref={desk}>
        <ul className="icons" aria-label="Kategori proyek">
          {FOLDERS.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => open(`folder/${f.id}`)}>
                <FolderIcon pattern={f.icon} />
                <span>{f.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {stable.map((item) => (
          <Window
            key={item.id}
            item={item}
            order={windows.items.indexOf(item)}
            isTop={topWindow(windows) === item.id}
            openFrom={origin?.id === item.id ? origin.rect : null}
            onClose={close}
            onFocus={raise}
            onMove={move}
          >
            {content(item.id, open)}
          </Window>
        ))}
      </main>
      <Taskbar onOpen={open} />
    </>
  );
}
