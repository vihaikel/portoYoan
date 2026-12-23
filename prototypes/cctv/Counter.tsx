'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CLASSES, MAX_THRESHOLD, MIN_THRESHOLD, MODEL_BYTES, RUNTIME_BYTES, countByClass } from './detect.ts';
import type { ClassId } from './detect.ts';
import type { Failure, Reply } from './worker.ts';

const SAMPLE = '/contoh/cctv.webp';
const DOWNLOAD_BYTES = MODEL_BYTES + RUNTIME_BYTES;

const FAILURES: Record<Failure, string> = {
  download: 'Gagal mengunduh model. Periksa koneksi internet Anda, lalu coba lagi. Contoh hasilnya tetap ada di tab Tampilan.',
  model: 'Model tidak bisa berjalan di browser ini. Coba lagi dengan Chrome, Edge, Firefox, atau Safari versi terbaru. Contoh hasilnya tetap ada di tab Tampilan.',
  photo: 'Gambar ini tidak bisa dibaca. Pilih berkas JPG atau PNG lain.',
};

type Phase =
  | { step: 'idle' | 'working' | 'ready' }
  | { step: 'downloading'; bytes: number }
  | { step: 'failed'; failure: Failure };
type Found = Extract<Reply, { type: 'found' }>;

const megabytes = (bytes: number) =>
  (bytes / 1e6).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const decimals = (value: number) =>
  value.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nameOf = (id: ClassId) => CLASSES.find((c) => c.id === id)?.name;

export function Counter() {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const worker = useRef<Worker | null>(null);
  /** Gambar yang sedang ditampilkan, untuk mengenali hasil yang datang terlambat. */
  const current = useRef(SAMPLE);
  const [photo, setPhoto] = useState(SAMPLE);
  const [phase, setPhase] = useState<Phase>({ step: 'idle' });
  const [found, setFound] = useState<Found | null>(null);
  const [threshold, setThreshold] = useState(0.35);
  const [only, setOnly] = useState<ClassId | null>(null);

  const failure = phase.step === 'failed' ? phase.failure : null;

  function stop() {
    worker.current?.terminate();
    worker.current = null;
  }

  useEffect(
    () => () => {
      stop();
      URL.revokeObjectURL(current.current);
    },
    [],
  );

  function fail(failure: Failure) {
    // Tanpa model, percobaan berikutnya harus mulai dari awal.
    if (failure !== 'photo') stop();
    setPhase({ step: 'failed', failure });
  }

  function start() {
    const started = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    started.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === 'progress') setPhase({ step: 'downloading', bytes: data.bytes });
      else if (data.type === 'working') setPhase({ step: 'working' });
      else if (data.photo !== current.current) return;
      else if (data.type === 'failed') fail(data.failure);
      else {
        setFound(data);
        setPhase({ step: 'ready' });
      }
    };
    started.onerror = () => fail('download');
    worker.current = started;
    setPhase({ step: 'downloading', bytes: 0 });
    started.postMessage(current.current);
  }

  function show(next: string) {
    // Gambar yang gagal dimuat boleh dicoba lagi.
    if (next === current.current && failure !== 'photo') return;
    URL.revokeObjectURL(current.current);
    current.current = next;
    setPhoto(next);
    setFound(null);
    setOnly(null);
    // Sebelum modelnya diunduh, gambar baru cukup ditampilkan.
    if (!worker.current) setPhase({ step: 'idle' });
    else {
      worker.current.postMessage(next);
      if (phase.step !== 'downloading') setPhase({ step: 'working' });
    }
  }

  const sure = found?.detections.filter((d) => d.confidence > threshold) ?? [];
  const counts = countByClass(sure);
  const shown = only === null ? sure : sure.filter((d) => d.classId === only);
  const needsModel = phase.step === 'idle' || failure === 'download' || failure === 'model';

  let status = '';
  if (phase.step === 'downloading') status = 'Mengunduh model...';
  else if (phase.step === 'working') status = 'Menghitung...';
  else if (phase.step === 'ready' && shown.length) status = `${shown.length} ${only === null ? 'objek' : nameOf(only)} ditemukan`;
  else if (phase.step === 'ready') status = 'Tidak ada yang ditemukan. Coba turunkan batas keyakinan.';

  return (
    <>
      {failure !== 'photo' && (
        <div className="photo">
          <img
            src={photo}
            {...(photo === SAMPLE && { width: 1280, height: 720 })}
            alt={photo === SAMPLE ? 'Rekaman CCTV Simpang Pajeksan: mobil, motor, becak, dan pejalan kaki' : 'Gambar yang Anda pilih'}
            onError={() => fail('photo')}
          />
          {found && (
            <div aria-hidden="true">
              {shown.map(({ classId, confidence, box: [left, top, right, bottom] }, i) => (
                <div
                  key={i}
                  className={left > found.width * 0.8 ? 'box box-end' : 'box'}
                  style={{
                    left: `${(left / found.width) * 100}%`,
                    top: `${(top / found.height) * 100}%`,
                    width: `${((right - left) / found.width) * 100}%`,
                    height: `${((bottom - top) / found.height) * 100}%`,
                  }}
                >
                  <span>{`${nameOf(classId)} ${decimals(confidence)}`}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {failure && (
        <p role="alert">
          {failure === 'photo' && photo === SAMPLE
            ? 'Gambar contoh gagal dimuat. Periksa koneksi internet Anda, lalu tekan Gambar contoh lagi.'
            : FAILURES[failure]}
        </p>
      )}
      {needsModel && (
        <div>
          <button
            type="button"
            className="btn btn-main"
            onClick={(e) => {
              // Tombol ini hilang setelah ditekan, jadi fokusnya dipindah dulu.
              e.currentTarget.closest<HTMLElement>('[role="tabpanel"]')?.focus({ preventScroll: true });
              start();
            }}
          >
            {failure ? 'Coba lagi' : `Unduh model dan hitung (${megabytes(DOWNLOAD_BYTES)} MB)`}
          </button>
        </div>
      )}
      <div className="tally">
        <b role="status">{status}</b>
        {phase.step === 'downloading' && (
          <div>
            <p className="dim">{`${megabytes(phase.bytes)} dari ${megabytes(DOWNLOAD_BYTES)} MB`}</p>
            <progress aria-label="Unduhan model" value={phase.bytes} max={DOWNLOAD_BYTES} />
          </div>
        )}
        {found && (
          <div className="choices" role="group" aria-label="Tampilkan jenis">
            <button type="button" className="btn" aria-pressed={only === null} onClick={() => setOnly(null)}>
              {`semua ${sure.length}`}
            </button>
            {CLASSES.map((c) => (
              <button key={c.id} type="button" className="btn" aria-pressed={only === c.id} onClick={() => setOnly(c.id)}>
                {`${c.name} ${counts[c.id]}`}
              </button>
            ))}
          </div>
        )}
      </div>
      {found && (
        <div className="sliders">
          <div>
            <label htmlFor={`${id}-threshold`}>Keyakinan</label>
            <input
              id={`${id}-threshold`}
              type="range"
              min={MIN_THRESHOLD}
              max={MAX_THRESHOLD}
              step={0.05}
              value={threshold}
              aria-valuetext={`minimal ${decimals(threshold)}`}
              onChange={(e) => setThreshold(e.target.valueAsNumber)}
            />
            <output htmlFor={`${id}-threshold`} aria-live="off">
              {decimals(threshold)}
            </output>
          </div>
        </div>
      )}
      <div>
        <div className="choices">
          <button type="button" className="btn" aria-pressed={photo === SAMPLE} onClick={() => show(SAMPLE)}>
            Gambar contoh
          </button>
          <button type="button" className="btn" aria-pressed={photo !== SAMPLE} onClick={() => picker.current?.click()}>
            Pilih gambar sendiri
          </button>
        </div>
        <input
          ref={picker}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) show(URL.createObjectURL(file));
            // Supaya berkas yang sama bisa dipilih lagi.
            e.target.value = '';
          }}
        />
      </div>
      <p className="dim">
        Gambar Anda diproses di perangkat ini, tidak dikirim atau disimpan. Wajah di gambar contoh disamarkan, jadi jumlahnya
        sedikit berbeda dari tab Tampilan.
      </p>
      <p className="dim">
        Model <a href="https://github.com/ultralytics/ultralytics" target="_blank" rel="noopener">YOLOv8n dari Ultralytics</a>, berlisensi AGPL-3.0. Situs ini
        memakai lisensi yang sama, dan <a href="https://github.com/vihaikel/portofolio" target="_blank" rel="noopener">kode sumbernya terbuka</a>.
      </p>
    </>
  );
}
