'use client';

import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { CameraPrivacy, CameraStart, isPreparing } from '../../components/CameraStart.tsx';
import { useFirstFocus } from '../../lib/useFirstFocus.ts';
import { useHands } from '../../lib/useHands.ts';
import { confetti, drawCamera, drawScene, halvesOf, movePieces } from './draw.ts';
import type { Piece } from './draw.ts';
import { FPS, HEIGHT, POINTS_CUT, POINTS_MISSED, POINTS_PER_LEVEL, WIDTH } from './game.ts';
import { createSession, toArena } from './session.ts';
import type { Mode, View } from './session.ts';

const INDEX_TIP = 8;

const isSame = (a: View, b: View) => (Object.keys(a) as (keyof View)[]).every((key) => a[key] === b[key]);

function message({ stage, level }: View, mode: Mode): { title: string; detail: string } | null {
  const show = mode === 'camera' ? 'Tunjukkan telunjuk Anda ke kamera' : 'Gerakkan mouse atau jari Anda di sini';
  if (stage === 'guide') return { title: 'Bersiap', detail: `${show}.` };
  if (stage === 'away') return { title: 'Berhenti sementara', detail: `${show} untuk melanjutkan.` };
  if (stage === 'paused') return { title: 'Dijeda', detail: 'Tekan Lanjut untuk meneruskan.' };
  if (stage === 'levelup') return { title: `Naik ke level ${level}`, detail: 'Buahnya makin cepat. Tekan Lanjut untuk meneruskan.' };
  return null;
}

export function FruitNinja() {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  /** Gambar kamera yang terakhir dibaca. */
  const picture = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const session = useRef<ReturnType<typeof createSession> | null>(null);
  const [mode, setMode] = useState<Mode>('pointer');
  const [view, setView] = useState<View | null>(null);

  const camera = useHands(video, ([hand], frame) => {
    session.current?.point(hand ? toArena(hand[INDEX_TIP], frame.width, frame.height) : null);
    if (picture.current) drawCamera(picture.current, frame);
  }, 1);
  const cameraStep = camera.state.step;

  function begin(chosen: Mode) {
    session.current = createSession(chosen);
    setMode(chosen);
    setView(session.current.view());
  }

  function leave() {
    camera.stop();
    session.current = null;
    setView(null);
  }

  // Permainan kamera mengikuti kameranya: mulai setelah siap, selesai jika kameranya mati.
  useEffect(() => {
    if (cameraStep === 'on') begin('camera');
    else if (mode === 'camera') {
      session.current = null;
      setView(null);
    }
  }, [cameraStep]);

  const isRunning = view !== null;
  useEffect(() => {
    if (!isRunning) return;
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pieces: Piece[] = [];
    let previous = performance.now();
    let level = 1;
    let request = requestAnimationFrame(function draw() {
      request = requestAnimationFrame(draw);
      const current = session.current;
      if (!current || !canvas.current) return;
      const now = performance.now();
      const cut = current.tick(now);
      const next = current.view();
      if (!isCalm) {
        pieces = movePieces(pieces, (Math.min(now - previous, 100) / 1000) * FPS);
        pieces.push(...cut.flatMap(halvesOf));
        if (next.level > level) pieces.push(...confetti());
      }
      previous = now;
      level = next.level;
      const { fruits, trail } = current.game;
      drawScene(canvas.current, { fruits, trail, tip: current.tip(), pieces, between: current.between() });
      setView((shown) => (shown && isSame(shown, next) ? shown : next));
    });
    return () => cancelAnimationFrame(request);
  }, [isRunning]);

  useFirstFocus(root, view ? 'game' : 'menu');

  function follow(e: PointerEvent<HTMLDivElement>) {
    if (mode !== 'pointer' || !e.isPrimary || !canvas.current) return;
    const box = canvas.current.getBoundingClientRect();
    session.current?.point({
      x: ((e.clientX - box.left) / box.width) * WIDTH,
      y: ((e.clientY - box.top) / box.height) * HEIGHT,
    });
  }

  function lift(e: PointerEvent<HTMLDivElement>) {
    if (mode === 'pointer' && e.isPrimary) session.current?.lift();
  }

  const text = view && message(view, mode);
  const isStopped = view?.stage === 'paused' || view?.stage === 'levelup' || view?.stage === 'away';

  return (
    <div className="stack" ref={root}>
      {!view && (
        <>
          {!isPreparing(camera) && (
            <p>{`Potong buahnya dengan ujung telunjuk. Terpotong +${POINTS_CUT}, terlewat −${POINTS_MISSED}, dan level naik setiap ${POINTS_PER_LEVEL} poin.`}</p>
          )}
          <CameraStart camera={camera} onPlay={() => begin('pointer')} />
        </>
      )}

      {view && (
        <p className="standing">
          <span>{`Skor ${view.score}`}</span>
          <span>{`Level ${view.level}`}</span>
          {mode === 'camera' && view.stage === 'playing' && !view.seen && <span className="dim">Telunjuk tidak terlihat</span>}
        </p>
      )}

      <div
        className="arena"
        hidden={!view && cameraStep !== 'downloading' && cameraStep !== 'starting'}
        onPointerDown={follow}
        onPointerMove={follow}
        onPointerLeave={lift}
        onPointerCancel={lift}
        onPointerUp={(e) => e.pointerType !== 'mouse' && lift(e)}
      >
        <video ref={video} width={640} height={480} autoPlay muted playsInline aria-label="Kamera Anda" hidden={mode === 'pointer' && view !== null} />
        {mode === 'camera' && view && <canvas ref={picture} className="picture" aria-hidden="true" />}
        <canvas ref={canvas} aria-hidden="true" />
        <div className="arena-text" role="status">
          {text && (
            <p>
              <b>{text.title}</b>
              {text.detail}
            </p>
          )}
        </div>
      </div>

      {view && (
        <div className="actions">
          <button
            type="button"
            className={isStopped ? 'btn btn-main' : 'btn'}
            data-first
            onClick={() => (isStopped ? session.current?.resume() : session.current?.pause())}
          >
            {isStopped ? 'Lanjut' : 'Jeda'}
          </button>
          <button type="button" className="btn" onClick={leave}>
            Berhenti
          </button>
        </div>
      )}

      <CameraPrivacy />
    </div>
  );
}
