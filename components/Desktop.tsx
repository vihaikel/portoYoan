'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { PROJECTS } from '../content/projects.ts';
import type { ProjectId } from '../content/projects.ts';
import { parseHash, toHash } from '../lib/address.ts';
import type { Address } from '../lib/address.ts';
import { nextStep } from '../lib/history.ts';
import type { Entry } from '../lib/history.ts';
import { PLACES } from '../lib/places.ts';
import type { PlaceId } from '../lib/places.ts';
import type { TabId } from '../lib/tabs.ts';
import {
  INITIAL_WINDOWS, closeWindow, keepInside, movePosition, openWindow, placeWindow, topWindow,
} from '../lib/windows.ts';
import type { OpenWindow, Point, WindowId, WindowsState } from '../lib/windows.ts';
import { About } from './About.tsx';
import { Contact } from './Contact.tsx';
import { EmailForm } from './EmailForm.tsx';
import { Experience } from './Experience.tsx';
import { Explorer } from './Explorer.tsx';
import { FolderIcon } from './FolderIcon.tsx';
import { ProjectView } from './ProjectView.tsx';
import { Skills } from './Skills.tsx';
import { Taskbar } from './Taskbar.tsx';
import { Wallpaper } from './Wallpaper.tsx';
import { Window, isPhone, windowDomId } from './Window.tsx';

/** Yang harus menerima fokus setelah jendela dibuka atau ditutup. */
type FocusRequest = { open: WindowId } | { closedBy: HTMLElement | null };

/** Selector elemen yang ditekan oleh tombol keyboard ini. */
const PRESSED_BY: Record<string, string> = { Enter: 'a, button', ' ': 'button' };

type HistoryState = { jendela?: Entry } | null;

const readEntry = () => (window.history.state as HistoryState)?.jendela;

/** Tab yang terbuka di tiap jendela proyek. Yang tidak tercatat berarti Deskripsi. */
type Tabs = Partial<Record<WindowId, TabId>>;

const projectOf = (id: WindowId) => (id.startsWith('proyek/') ? (id.slice('proyek/'.length) as ProjectId) : null);

/** Alamat hanya bisa membuka tab Trial di proyek yang punya prototype. */
function tabFrom({ id, tab }: Address): TabId {
  const project = projectOf(id);
  return tab === 'trial' && project && PROJECTS[project].demo ? 'trial' : 'deskripsi';
}

/** Yang terbuka di dalam jendela, supaya ikut tertulis di alamat. */
type Inside = { tabs: Tabs; place: PlaceId };

function writeEntry(entry: Entry, how: 'push' | 'replace', { tabs, place }: Inside) {
  const tab = entry.top && tabs[entry.top] === 'trial' ? 'trial' : null;
  const url = entry.top ? toHash(entry.top, { tab, place }) : window.location.pathname + window.location.search;
  const state: HistoryState = { jendela: entry };
  if (how === 'push') window.history.pushState(state, '', url);
  else window.history.replaceState(state, '', url);
}

export function Desktop() {
  const [windows, setWindows] = useState<WindowsState>(INITIAL_WINDOWS);
  const [origin, setOrigin] = useState<{ id: WindowId; rect: DOMRect } | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [tabs, setTabs] = useState<Tabs>({});
  const [place, setPlace] = useState<PlaceId>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const current = useRef(windows);
  const inside = useRef<Inside>({ tabs, place });
  const isMenuOpen = useRef(false);
  const openers = useRef(new Map<WindowId, HTMLElement>());
  const desk = useRef<HTMLElement>(null);
  /** Sedang mundur sendiri di riwayat, menunggu popstate. */
  const goingBack = useRef(false);

  const update = useCallback((next: WindowsState) => {
    current.current = next;
    setWindows(next);
  }, []);

  const updateTab = useCallback((id: WindowId, tab: TabId) => {
    if ((inside.current.tabs[id] ?? 'deskripsi') === tab) return;
    inside.current = { ...inside.current, tabs: { ...inside.current.tabs, [id]: tab } };
    setTabs(inside.current.tabs);
  }, []);

  const updatePlace = useCallback((next: PlaceId) => {
    inside.current = { ...inside.current, place: next };
    setPlace(next);
  }, []);

  const showMenu = useCallback((next: boolean) => {
    isMenuOpen.current = next;
    setMenuOpen(next);
  }, []);

  const settleHistory = useCallback(() => {
    if (goingBack.current) return;
    const step = nextStep(readEntry() ?? { top: null }, current.current);
    if (step.how === 'back') {
      goingBack.current = true;
      window.history.back();
    } else if (step.how !== 'none') {
      writeEntry(step.entry, step.how, inside.current);
    } else {
      // Setelah mundur ke File Explorer, folder di alamatnya bisa berbeda dari yang sedang terbuka.
      const entry = readEntry();
      if (entry?.top === 'project' && window.location.hash !== toHash('project', inside.current)) {
        writeEntry(entry, 'replace', inside.current);
      }
    }
  }, []);

  const open = useCallback(
    (id: WindowId, opener: HTMLElement) => {
      const isNew = !current.current.items.some((w) => w.id === id);
      openers.current.set(id, opener);
      if (isNew) setOrigin({ id, rect: opener.getBoundingClientRect() });
      update(openWindow(current.current, id));
      settleHistory();
      setFocusRequest({ open: id });
    },
    [settleHistory, update],
  );

  const close = useCallback(
    (id: WindowId) => {
      update(closeWindow(current.current, id));
      updateTab(id, 'deskripsi');
      if (id === 'project') updatePlace('home');
      settleHistory();
      setFocusRequest({ closedBy: openers.current.get(id) ?? null });
      openers.current.delete(id);
    },
    [settleHistory, update, updatePlace, updateTab],
  );

  const raise = useCallback(
    (id: WindowId) => {
      if (topWindow(current.current) === id) return;
      update(openWindow(current.current, id));
      settleHistory();
    },
    [settleHistory, update],
  );

  const show = useCallback(
    (id: WindowId) => {
      raise(id);
      setFocusRequest({ open: id });
    },
    [raise],
  );

  /** Folder dibuka di jendela yang sama. Tombol Kembali di browser mengembalikan folder sebelumnya. */
  const openPlace = useCallback(
    (next: PlaceId, opener?: HTMLElement) => {
      const from = inside.current.place;
      updatePlace(next);
      if (topWindow(current.current) !== 'project') {
        if (opener) open('project', opener);
        return;
      }
      // Jika sedang mundur, settleHistory yang menulis alamatnya nanti.
      if (next !== from && !goingBack.current) {
        writeEntry({ top: 'project', under: 'project', from }, 'push', inside.current);
      }
      setFocusRequest({ open: 'project' });
    },
    [open, updatePlace],
  );

  const goUp = useCallback(() => {
    const parent = PLACES.get(inside.current.place)?.parent;
    if (!parent || goingBack.current) return;
    const entry = readEntry();
    if (entry?.top === 'project' && entry.from === parent) {
      window.history.back();
      return;
    }
    updatePlace(parent);
    writeEntry({ ...entry, top: 'project' }, 'replace', inside.current);
    setFocusRequest({ open: 'project' });
  }, [updatePlace]);

  /** Tab Trial ikut tertulis di alamat, supaya tautannya bisa disalin dan halamannya bisa dimuat ulang. */
  const chooseTab = useCallback(
    (id: WindowId, tab: TabId) => {
      updateTab(id, tab);
      const entry = readEntry();
      if (entry?.top === id) writeEntry(entry, 'replace', inside.current);
    },
    [updateTab],
  );

  const move = useCallback(
    (id: WindowId, pos: Point) => update(movePosition(current.current, id, pos)),
    [update],
  );

  /** Merapikan letak satu jendela, atau semuanya jika ukuran browser berubah. */
  const refit = useCallback(
    (only?: WindowId) => {
      const el = desk.current;
      if (!el || isPhone()) return;
      const area = { w: el.clientWidth, h: el.clientHeight };
      let next = current.current;
      for (const { id, pos, slot } of next.items) {
        const box = document.getElementById(windowDomId(id));
        if (!box || (only && only !== id)) continue;
        const size = { w: box.offsetWidth, h: box.offsetHeight };
        const fit = pos ? keepInside(pos, size, area) : placeWindow(size, area, slot);
        if (fit.x !== pos?.x || fit.y !== pos.y) next = movePosition(next, id, fit);
      }
      if (next !== current.current) update(next);
    },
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
    /** Menampilkan jendela dari alamat yang diketik, ditautkan, atau dituju tombol Kembali. */
    const followAddress = () => {
      const before = topWindow(current.current);
      const known = readEntry();
      const address = parseHash(window.location.hash);
      const id = known ? known.top : (address?.id ?? 'tentang');
      if (address && address.id === id) {
        const tab = tabFrom(address);
        // Alamat tanpa /trial tidak menutup tab Tampilan yang sedang terbuka.
        if (tab === 'trial' || inside.current.tabs[id] === 'trial') updateTab(id, tab);
        if (address.place) updatePlace(address.place);
      }
      update(id ? openWindow(current.current, id) : { ...current.current, items: [] });
      if (!known) writeEntry({ top: id, under: before }, 'replace', inside.current);
      setFocusRequest(id ? { open: id } : { closedBy: null });
    };
    const onPopState = () => {
      // Gambar yang diperbesar ditutup lebih dulu. Dialog yang ditutup mengembalikan fokus ke jendelanya,
      // dan jika itu terjadi sesudah mundur, jendelanya terangkat lagi.
      document.querySelector<HTMLDialogElement>('dialog[open]')?.close();
      if (!goingBack.current) return followAddress();
      goingBack.current = false;
      settleHistory();
    };
    const onKey = (e: KeyboardEvent) => {
      // Tombol yang ditahan hanya dihitung sekali. Tanpa ini, Esc menutup semua jendela,
      // dan Enter di tombol x langsung membuka jendelanya lagi.
      if (e.repeat) {
        const pressed = PRESSED_BY[e.key];
        if (pressed && (e.target as Element).closest(pressed)) e.preventDefault();
        return;
      }
      // Esc di gambar yang diperbesar hanya menutup gambarnya.
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape' && isMenuOpen.current) {
        showMenu(false);
        document.getElementById('start')?.focus();
        return;
      }
      const top = topWindow(current.current);
      if (e.key === 'Escape' && top) close(top);
    };
    const onResize = () => refit();

    const address = parseHash(window.location.hash);
    if (address) {
      update(openWindow(current.current, address.id));
      updateTab(address.id, tabFrom(address));
      if (address.place) updatePlace(address.place);
    }
    // Isi state lain milik Next.js harus ikut, karena Next.js memuat ulang halaman jika state itu hilang.
    const entry: Entry = { ...readEntry(), top: address?.id ?? 'tentang' };
    const url = window.location.hash && !address ? toHash('tentang') : window.location.href;
    window.history.replaceState({ ...window.history.state, jendela: entry }, '', url);

    window.addEventListener('popstate', onPopState);
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
    };
  }, [close, refit, settleHistory, showMenu, update, updatePlace, updateTab]);

  // Urutan di halaman tetap, hanya z-index yang berubah. Memindahkan elemen saat ditekan bisa membatalkan klik.
  const stable = [...windows.items].sort((a, b) => a.slot - b.slot);

  const top = topWindow(windows);

  const content = (id: WindowId): ReactNode => {
    switch (id) {
      case 'tentang': return <About onOpen={open} />;
      case 'skills': return <Skills />;
      case 'pengalaman': return <Experience onOpen={open} />;
      case 'project': {
        const page = place === 'tentang' || place === 'skills' || place === 'pengalaman' ? content(place) : null;
        return <Explorer place={place} page={page} onPlace={openPlace} onUp={goUp} onOpen={open} />;
      }
      case 'kontak': return <Contact onOpen={open} />;
      case 'email': return <Contact onOpen={open} onlyEmail />;
      case 'tulis-email': return <EmailForm />;
      default: {
        const project = projectOf(id);
        return project && <ProjectView id={project} tab={tabs[id] ?? 'deskripsi'} onTab={(tab) => chooseTab(id, tab)} />;
      }
    }
  };

  return (
    <>
      <main id="desk" className="desk" ref={desk}>
        {/* Prototype yang sedang dicoba tidak perlu berbagi tenaga dengan animasi latar. */}
        <Wallpaper paused={top !== null && tabs[top] === 'trial'} />
        <div className="icons">
          <button type="button" className="icon" onClick={(e) => open('project', e.currentTarget)}>
            <FolderIcon pattern={[]} />
            <span>File Explorer</span>
          </button>
        </div>
        {stable.map((item) => (
          <Window
            key={item.id}
            item={item}
            order={windows.items.indexOf(item)}
            isTop={top === item.id}
            openFrom={origin?.id === item.id ? origin.rect : null}
            onClose={close}
            onFocus={raise}
            onMove={move}
            onResized={refit}
          >
            {content(item.id)}
          </Window>
        ))}
      </main>
      <Taskbar windows={stable} top={top} menuOpen={menuOpen} onMenu={showMenu} onOpen={open} onPlace={openPlace} onShow={show} />
    </>
  );
}
