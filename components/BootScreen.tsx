'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PROFILE } from '../content/profile.ts';
import { FIRST_DELAY, SEGMENTS, TAKEN_OVER, isEntryKey, rememberVisit, segmentDelay, statusText } from '../lib/boot.ts';
import type { Point } from '../lib/windows.ts';
import { ClusterBackground } from './ClusterBackground.tsx';
import { Eyes } from './Eyes.tsx';

const DOUBLE_CLICK_MS = 400;

/** Tujuan fokus setelah masuk: tombol kontak di jendela Tentang, jika Tentang di depan. */
function focusHome() {
  document.querySelector<HTMLElement>('#jendela-tentang.top .btn-main')?.focus({ preventScroll: true });
}

/** Selama tombol masuk masih ditahan, ulangannya tidak boleh sampai ke desktop. */
function focusHomeAfterRelease() {
  const swallow = (e: KeyboardEvent) => {
    if (!e.repeat) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const release = () => {
    window.removeEventListener('keydown', swallow, true);
    focusHome();
  };
  window.addEventListener('keydown', swallow, true);
  window.addEventListener('keyup', release, { capture: true, once: true });
}

/** Klik kedua dari klik ganda tidak boleh menekan folder atau tombol di balik layar pembuka. */
function swallowExtraClicks() {
  const swallow = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener('click', swallow, true);
  window.setTimeout(() => window.removeEventListener('click', swallow, true), DOUBLE_CLICK_MS);
}

export function BootScreen() {
  const [active, setActive] = useState(false);
  const [left, setLeft] = useState(false);
  const [calm, setCalm] = useState(false);
  const [filled, setFilled] = useState(0);
  const [target, setTarget] = useState<Point | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLElement>(null);
  const mouse = useRef<Point | null>(null);
  const ready = filled >= SEGMENTS;

  const enter = useCallback(() => {
    delete document.documentElement.dataset.pembuka;
    rememberVisit();
    setActive(false);
    setLeft(true);
  }, []);

  useLayoutEffect(() => {
    // Skrip di <head> yang memutuskan apakah kunjungan ini memakai layar pembuka.
    const { dataset } = document.documentElement;
    if (!dataset.pembuka) {
      rememberVisit();
      setLeft(true);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCalm(true);
      setFilled(SEGMENTS);
    }
    dataset.pembuka = TAKEN_OVER;
    setActive(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    const behind = [document.getElementById('desk'), document.getElementById('task')];
    behind.forEach((el) => el && (el.inert = true));
    screen.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (!isEntryKey(e)) return;
      e.preventDefault();
      e.stopPropagation();
      enter();
      focusHomeAfterRelease();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      behind.forEach((el) => el && (el.inert = false));
    };
  }, [active, enter]);

  useEffect(() => {
    if (!active || ready) return;
    const timer = window.setTimeout(() => setFilled(filled + 1), filled ? segmentDelay(filled) : FIRST_DELAY);
    return () => window.clearTimeout(timer);
  }, [active, filled, ready]);

  useLayoutEffect(() => {
    if (!active) return;
    if (ready) {
      setTarget(mouse.current);
      return;
    }
    const tip = bar.current?.children[Math.max(0, filled - 1)]?.getBoundingClientRect();
    if (tip) setTarget({ x: tip.right, y: tip.top + tip.height / 2 });
  }, [active, filled, ready]);

  if (left) return null;

  return (
    <section
      ref={screen}
      className="boot"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Layar pembuka"
      onClick={() => {
        enter();
        swallowExtraClicks();
        window.setTimeout(focusHome);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        mouse.current = { x: e.clientX, y: e.clientY };
        if (ready) setTarget(mouse.current);
      }}
    >
      {active && <ClusterBackground filled={filled} />}
      <div className="boot-body">
        <Eyes target={target} calm={calm} />
        <p className="boot-name">{PROFILE.name}</p>
        <p>{PROFILE.tagline}</p>
        <div
          ref={bar}
          className="boot-bar"
          role="progressbar"
          aria-label="Memuat portofolio"
          aria-valuemin={0}
          aria-valuemax={SEGMENTS}
          aria-valuenow={filled}
          aria-valuetext={statusText(filled)}
        >
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <i key={i} className={i < filled ? 'on' : undefined} />
          ))}
        </div>
        <p className="dim">{statusText(filled)}</p>
        <button type="button" className={ready ? 'boot-enter ready' : 'boot-enter'}>
          Klik atau tekan tombol apa saja untuk masuk
        </button>
      </div>
    </section>
  );
}
