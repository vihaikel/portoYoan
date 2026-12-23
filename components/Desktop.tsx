'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FOLDERS, PROJECTS } from '../content/projects.ts';
import type { FolderId, ProjectId } from '../content/projects.ts';
import { parseHash, toHash } from '../lib/address.ts';
import type { Address } from '../lib/address.ts';
import { nextStep } from '../lib/history.ts';
import type { Entry } from '../lib/history.ts';
import type { TabId } from '../lib/tabs.ts';
import {
  INITIAL_WINDOWS, closeWindow, keepInside, movePosition, openWindow, placeWindow, topWindow,
} from '../lib/windows.ts';
import type { OpenWindow, Point, WindowId, WindowsState } from '../lib/windows.ts';
import { About } from './About.tsx';
import { Contact } from './Contact.tsx';
import { FolderIcon } from './FolderIcon.tsx';
import { FolderView } from './FolderView.tsx';
import { Learning } from './Learning.tsx';
import { ProjectView } from './ProjectView.tsx';
import { Taskbar } from './Taskbar.tsx';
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

function writeEntry(entry: Entry, how: 'push' | 'replace', tabs: Tabs) {
  const tab = entry.top && tabs[entry.top] === 'trial' ? 'trial' : null;
  const url = entry.top ? toHash(entry.top, tab) : window.location.pathname + window.location.search;
  const state: HistoryState = { jendela: entry };
  if (how === 'push') window.history.pushState(state, '', url);
  else window.history.replaceState(state, '', url);
}

function content(id: WindowId, open: OpenWindow, tabs: Tabs, onTab: (id: WindowId, tab: TabId) => void): ReactNode {
  if (id === 'tentang') return <About onOpen={open} />;
  if (id === 'kontak') return <Contact />;
  if (id === 'belajar') return <Learning />;
  if (id.startsWith('folder/')) return <FolderView id={id.slice('folder/'.length) as FolderId} onOpen={open} />;
  const project = projectOf(id);
  return project && <ProjectView id={project} tab={tabs[id] ?? 'deskripsi'} onTab={(tab) => onTab(id, tab)} />;
}

export function Desktop() {
  const [windows, setWindows] = useState<WindowsState>(INITIAL_WINDOWS);
  const [origin, setOrigin] = useState<{ id: WindowId; rect: DOMRect } | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [tabs, setTabs] = useState<Tabs>({});
  const current = useRef(windows);
  const currentTabs = useRef(tabs);
  const openers = useRef(new Map<WindowId, HTMLElement>());
  const desk = useRef<HTMLElement>(null);
  /** Sedang mundur sendiri di riwayat, menunggu popstate. */
  const goingBack = useRef(false);

  const update = useCallback((next: WindowsState) => {
    current.current = next;
    setWindows(next);
  }, []);

  const updateTab = useCallback((id: WindowId, tab: TabId) => {
    if ((currentTabs.current[id] ?? 'deskripsi') === tab) return;
    currentTabs.current = { ...currentTabs.current, [id]: tab };
    setTabs(currentTabs.current);
  }, []);

  const settleHistory = useCallback(() => {
    if (goingBack.current) return;
    const step = nextStep(readEntry() ?? { top: null }, current.current);
    if (step.how === 'back') {
      goingBack.current = true;
      window.history.back();
    } else if (step.how !== 'none') {
      writeEntry(step.entry, step.how, currentTabs.current);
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
      settleHistory();
      setFocusRequest({ closedBy: openers.current.get(id) ?? null });
      openers.current.delete(id);
    },
    [settleHistory, update],
  );

  const raise = useCallback(
    (id: WindowId) => {
      if (topWindow(current.current) === id) return;
      update(openWindow(current.current, id));
      settleHistory();
    },
    [settleHistory, update],
  );

  /** Tab Trial ikut tertulis di alamat, supaya tautannya bisa disalin dan halamannya bisa dimuat ulang. */
  const chooseTab = useCallback(
    (id: WindowId, tab: TabId) => {
      updateTab(id, tab);
      const entry = readEntry();
      if (entry?.top === id) writeEntry(entry, 'replace', currentTabs.current);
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
        if (tab === 'trial' || currentTabs.current[id] === 'trial') updateTab(id, tab);
      }
      update(id ? openWindow(current.current, id) : { ...current.current, items: [] });
      if (!known) writeEntry({ top: id, under: before }, 'replace', currentTabs.current);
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
      const top = topWindow(current.current);
      if (e.key === 'Escape' && top) close(top);
    };
    const onResize = () => refit();

    const address = parseHash(window.location.hash);
    if (address) {
      update(openWindow(current.current, address.id));
      updateTab(address.id, tabFrom(address));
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
  }, [close, refit, settleHistory, update, updateTab]);

  // Urutan di halaman tetap, hanya z-index yang berubah. Memindahkan elemen saat ditekan bisa membatalkan klik.
  const stable = [...windows.items].sort((a, b) => a.slot - b.slot);

  return (
    <>
      <main id="desk" className="desk" ref={desk}>
        <ul className="icons" aria-label="Kategori proyek">
          {FOLDERS.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={(e) => open(`folder/${f.id}`, e.currentTarget)}>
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
            onResized={refit}
          >
            {content(item.id, open, tabs, chooseTab)}
          </Window>
        ))}
      </main>
      <Taskbar onOpen={open} />
    </>
  );
}
