'use client';

import { useEffect, useRef, useState } from 'react';
import { APPS } from '../content/apps.ts';
import { PROFILE } from '../content/profile.ts';
import type { PlaceId } from '../lib/places.ts';
import { windowTitle } from '../lib/windows.ts';
import type { OpenWindow, WindowId, WindowItem } from '../lib/windows.ts';
import { PixelIcon } from './PixelIcon.tsx';

const PAGES = [
  ['tentang', 'Tentang'],
  ['skills', 'Skills'],
  ['pengalaman', 'Pengalaman'],
] as const;

const timeNow = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

/** Kosong di HTML statis, karena jamnya baru diketahui di browser pengunjung. */
function Clock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    setTime(timeNow());
    const timer = window.setInterval(() => setTime(timeNow()), 5000);
    return () => window.clearInterval(timer);
  }, []);
  return <time className="clock">{time}</time>;
}

type Props = {
  windows: readonly WindowItem[];
  top: WindowId | null;
  menuOpen: boolean;
  onMenu: (open: boolean) => void;
  onOpen: OpenWindow;
  /** Membuka folder di File Explorer. */
  onPlace: (place: PlaceId, opener: HTMLElement) => void;
  /** Membawa jendela yang sudah terbuka ke depan. */
  onShow: (id: WindowId) => void;
};

export function Taskbar({ windows, top, menuOpen, onMenu, onOpen, onPlace, onShow }: Props) {
  const nav = useRef<HTMLElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // Di layar sempit deretan jendelanya digeser, jadi tombol jendela teratas dibawa ke tempat yang terlihat.
  useEffect(() => {
    const box = list.current;
    const button = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !button) return;
    const { left, right } = box.getBoundingClientRect();
    const at = button.getBoundingClientRect();
    if (at.left < left) box.scrollLeft += at.left - left;
    else if (at.right > right) box.scrollLeft += at.right - right;
  }, [top, windows.length]);

  // Menu tertutup saat pengunjung menekan atau berpindah ke luar bilah bawah.
  useEffect(() => {
    if (!menuOpen) return;
    const leave = (e: Event) => {
      if (!nav.current?.contains(e.target as Node)) onMenu(false);
    };
    document.addEventListener('pointerdown', leave, true);
    document.addEventListener('focusin', leave);
    return () => {
      document.removeEventListener('pointerdown', leave, true);
      document.removeEventListener('focusin', leave);
    };
  }, [menuOpen, onMenu]);

  const choose = (id: WindowId) => {
    onMenu(false);
    // Isi menunya hilang, jadi fokus nanti kembali ke tombol menu.
    if (start.current) onOpen(id, start.current);
  };
  const chooseProjects = () => {
    onMenu(false);
    if (start.current) onPlace('projects', start.current);
  };

  return (
    <nav id="task" ref={nav} className="task" aria-label="Bilah bawah">
      <button
        ref={start}
        id="start"
        type="button"
        className="btn start"
        aria-label="Menu"
        aria-expanded={menuOpen}
        aria-controls="menu"
        onClick={() => onMenu(!menuOpen)}
      >
        <PixelIcon name="menu" />
      </button>
      <div id="menu" className="menu" hidden={!menuOpen}>
        <p className="menu-name">{PROFILE.name}</p>
        <p className="dim">Mencari magang ML dan AI</p>
        <ul>
          {PAGES.map(([id, label]) => (
            <li key={id}>
              <button type="button" onClick={() => choose(id)}>
                <PixelIcon name={id} />
                {label}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={chooseProjects}>
              <PixelIcon name="project" />
              Projects
            </button>
          </li>
        </ul>
        <h2 id="menu-apps">Apps</h2>
        <ul aria-labelledby="menu-apps">
          {APPS.map((app) => (
            <li key={app.id}>
              {'href' in app ? (
                <a href={app.href} target="_blank" rel="noopener" onClick={() => onMenu(false)}>
                  <PixelIcon name={app.id} />
                  {app.name}
                </a>
              ) : (
                <button type="button" onClick={() => choose(app.opens)}>
                  <PixelIcon name={app.id} />
                  {app.name}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
      <ul ref={list} className="open-windows" aria-label="Jendela yang terbuka">
        {windows.map(({ id }) => (
          <li key={id}>
            <button type="button" className="btn" aria-current={id === top || undefined} onClick={() => onShow(id)}>
              {windowTitle(id)}
            </button>
          </li>
        ))}
      </ul>
      <Clock />
    </nav>
  );
}
