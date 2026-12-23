import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

/** Tombol yang tadi difokus hilang saat layarnya berganti, jadi fokusnya pindah ke elemen data-first di layar baru. */
export function useFirstFocus(root: RefObject<HTMLElement | null>, screen: string) {
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    // Fokus di jendela atau halaman yang memuat layar ini juga dihitung: Safari tidak memfokus tombol yang diklik.
    const at = document.activeElement;
    if (at && !at.contains(root.current) && !root.current?.contains(at)) return;
    root.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
  }, [screen, root]);
}
