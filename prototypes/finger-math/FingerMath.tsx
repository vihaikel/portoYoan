'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CameraView, drawHands } from '../../components/CameraView.tsx';
import { DownloadProgress, megabytes } from '../../components/DownloadProgress.tsx';
import { HANDS_BYTES, useHands } from '../../lib/useHands.ts';
import { countAllHands } from './fingers.ts';
import { LEVELS, MAX_TOWER, QUESTIONS_PER_ROUND, roundStats } from './game.ts';
import type { Level } from './game.ts';
import { createSession } from './session.ts';
import type { Mode, View } from './session.ts';

const LEVEL_NUMBERS = Object.keys(LEVELS).map(Number) as Level[];

const isSame = (a: View, b: View) => (Object.keys(a) as (keyof View)[]).every((key) => a[key] === b[key]);

function message({ stage, last }: View): string {
  if (stage === 'guide') return 'Tunjukkan tangan Anda ke kamera.';
  if (stage === 'paused') return 'Berhenti sementara. Tunjukkan tangan Anda untuk melanjutkan.';
  if (stage !== 'feedback' || !last) return '';
  if (last.correct) return `Benar, +${last.points}`;
  return `${last.given === null ? 'Waktu habis' : 'Kurang tepat'}, jawabannya ${last.answer}`;
}

function Tower({ height }: { height: number }) {
  return (
    <div className="tower" role="img" aria-label={`Menara: ${height} dari ${MAX_TOWER} kotak`}>
      {Array.from({ length: height }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  );
}

export function FingerMath() {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const session = useRef<ReturnType<typeof createSession> | null>(null);
  /** Hasil gambar kamera terbaru yang belum dipakai permainan. */
  const count = useRef<number | null | undefined>(undefined);
  const [level, setLevel] = useState<Level>(1);
  const [mode, setMode] = useState<Mode>('keyboard');
  const [view, setView] = useState<View | null>(null);
  const [typed, setTyped] = useState('');

  const camera = useHands(video, (hands) => {
    count.current = countAllHands(hands);
    drawHands(overlay.current, video.current, hands);
  });
  const cameraStep = camera.state.step;

  function begin(chosen: Mode) {
    count.current = undefined;
    session.current = createSession(level, chosen);
    setMode(chosen);
    setTyped('');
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

  const stage = view?.stage;
  const isRunning = stage !== undefined && stage !== 'result';
  useEffect(() => {
    if (!isRunning) return;
    let request = requestAnimationFrame(function step() {
      request = requestAnimationFrame(step);
      const current = session.current;
      if (!current) return;
      current.tick(performance.now(), count.current);
      count.current = undefined;
      const next = current.view();
      setView((previous) => (previous && isSame(previous, next) ? previous : next));
    });
    return () => cancelAnimationFrame(request);
  }, [isRunning]);

  // Tombol dan kolom yang tadi difokus hilang saat layarnya berganti.
  const screen = !view ? 'menu' : stage === 'result' ? 'result' : 'game';
  const shownScreen = useRef(screen);
  useEffect(() => {
    if (shownScreen.current === screen) return;
    shownScreen.current = screen;
    if (document.activeElement !== document.body && !root.current?.contains(document.activeElement)) return;
    root.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
  }, [screen]);

  const isPreparing = cameraStep === 'asking' || cameraStep === 'downloading' || cameraStep === 'starting';
  const stats = view && roundStats(view);

  return (
    <div className="stack" ref={root}>
      {screen === 'menu' && !isPreparing && (
        <>
          <div className="choices" role="group" aria-label="Level">
            {LEVEL_NUMBERS.map((number) => (
              <button key={number} type="button" className="btn" aria-pressed={level === number} onClick={() => setLevel(number)}>
                {LEVELS[number].name}
              </button>
            ))}
          </div>
          <p className="dim">
            {`${QUESTIONS_PER_ROUND} soal. `}
            {LEVELS[level].timeLimit ? `Waktunya ${LEVELS[level].timeLimit} detik per soal.` : 'Tanpa batas waktu.'}
          </p>
          {camera.state.step === 'failed' && <p role="alert">{`${camera.state.message} Anda juga bisa main tanpa kamera.`}</p>}
          <div className="actions">
            <button
              type="button"
              className="btn btn-main"
              data-first
              onClick={(e) => {
                // Tombol ini hilang setelah ditekan, jadi fokusnya dipindah dulu.
                e.currentTarget.closest<HTMLElement>('[role="tabpanel"]')?.focus({ preventScroll: true });
                camera.start();
              }}
            >
              {`Nyalakan kamera (unduh ${megabytes(HANDS_BYTES)} MB)`}
            </button>
            <button type="button" className="btn" onClick={() => begin('keyboard')}>
              Main tanpa kamera
            </button>
          </div>
        </>
      )}

      {isPreparing && (
        <div className="tally">
          <b role="status">
            {cameraStep === 'asking' ? 'Menunggu izin kamera...' : cameraStep === 'downloading' ? 'Mengunduh pembaca tangan...' : 'Menyiapkan pembaca tangan...'}
          </b>
          {camera.state.step === 'downloading' && <DownloadProgress bytes={camera.state.bytes} total={HANDS_BYTES} />}
          <div className="actions">
            <button type="button" className="btn" onClick={leave}>
              Batal
            </button>
          </div>
        </div>
      )}

      <div className="math">
        {view && screen === 'game' && (
          <div key="question" className="stack">
            <p className="standing dim">
              <span>{`Soal ${Math.min(view.history.length + (stage === 'feedback' ? 0 : 1), QUESTIONS_PER_ROUND)} dari ${QUESTIONS_PER_ROUND}`}</span>
              <span>{`Skor ${view.score}`}</span>
              {view.secondsLeft !== null && <span>{`${view.secondsLeft} detik`}</span>}
            </p>
            <p className="question" role="status">
              {stage === 'guide' ? 'Bersiap' : `${view.question?.text} = ${stage === 'feedback' ? view.last?.answer : '?'}`}
            </p>
            {mode === 'keyboard' && (
              <form
                className="typed"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (typed === '' || stage !== 'playing') return;
                  session.current?.answer(Number(typed));
                  setTyped('');
                }}
              >
                <label htmlFor={`${id}-answer`}>Jawaban</label>
                <input
                  id={`${id}-answer`}
                  data-first
                  inputMode="numeric"
                  autoComplete="off"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 2))}
                />
                <button type="submit" className="btn btn-main">
                  Jawab
                </button>
              </form>
            )}
          </div>
        )}
        <CameraView
          key="camera"
          video={video}
          overlay={overlay}
          shown={(cameraStep === 'downloading' || cameraStep === 'starting' || cameraStep === 'on') && screen !== 'result'}
        />
        {view && screen === 'game' && <Tower key="tower" height={view.tower} />}
      </div>

      {view && screen === 'game' && (
        <>
          {mode === 'camera' && (
            <div className="reading">
              <b>{`Terbaca ${view.reading ?? '-'}`}</b>
              <span className="hold" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} className={view.progress * 10 > i ? 'on' : undefined} />
                ))}
              </span>
              <span className="dim">{stage === 'playing' && !view.ready && view.reading !== null ? 'Ganti jari Anda dulu' : 'Tahan 1 detik'}</span>
            </div>
          )}
          <p className="verdict" role="status">
            {message(view)}
          </p>
          <div>
            <button type="button" className="btn" onClick={leave}>
              Berhenti
            </button>
          </div>
        </>
      )}

      {view && stats && screen === 'result' && (
        <>
          <div className="math">
            <div className="stack">
              <p className="question" role="status">{`Skor ${view.score}`}</p>
              <p>{`${stats.correct} benar, ${stats.wrong} salah (${stats.percent}%). Menara setinggi ${view.tower} kotak.`}</p>
              <ol className="answers">
                {view.history.map((h, i) => (
                  <li key={i}>
                    {`${h.text} = ${h.answer}`}
                    <span className="dim">{h.correct ? 'benar' : h.given === null ? 'waktu habis' : `Anda: ${h.given}`}</span>
                  </li>
                ))}
              </ol>
            </div>
            <Tower height={view.tower} />
          </div>
          <div className="actions">
            <button type="button" className="btn btn-main" data-first onClick={() => begin(mode)}>
              Main lagi
            </button>
            <button type="button" className="btn" onClick={leave}>
              Ganti level
            </button>
          </div>
        </>
      )}

      <p className="dim">
        Kamera baru menyala setelah tombolnya ditekan, dan mati saat tab ini ditutup. Gambarnya diproses di perangkat ini, tidak
        dikirim atau disimpan.
      </p>
    </div>
  );
}
