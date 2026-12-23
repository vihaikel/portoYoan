'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { LoadStatus } from '../../components/LoadStatus.tsx';
import { fetchData, useLoaded } from '../../lib/useLoaded.ts';
import { BLOCKS, BLOCK_HOURS, LEVELS, MONTHS, cellAt, extremes, highestCell, hoursAt, levelOf, moveCell, rangeOf } from './air.ts';
import type { AirData, Cell, CellPosition } from './air.ts';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/** Wajah tiap kategori sebagai gambar latar, satu piksel per satuan. */
const FACES = LEVELS.map(({ face }) => {
  const dots = face.flatMap((row, y) => [...row].map((dot, x) => (dot === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 11" shape-rendering="crispEdges"><path fill="#cfcfd3" d="${dots}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
});

const clock = (hour: number) => `${String(hour).padStart(2, '0')}.00`;

const span = (block: number) => `pukul ${clock(block * BLOCK_HOURS)}–${clock((block + 1) * BLOCK_HOURS)}`;

const momentName = ({ month, block }: CellPosition) => `${MONTH_NAMES[month]} ${span(block)}`;

const describe = (at: CellPosition, cell: Cell | null) =>
  `${momentName(at)}: ${
    cell ? `AQI ${Math.round(cell.mean)}, ${LEVELS[levelOf(cell.mean)].name.toLowerCase()}` : 'tidak ada data'
  }`;

function Grid({ data, year }: { data: AirData; year: string | null }) {
  const [at, setAt] = useState<CellPosition>(() => highestCell(data, year));
  const grid = useRef<HTMLDivElement>(null);
  const chosen = cellAt(data, year, at);
  const typical = extremes(data, year);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = moveCell(at, e.key);
    if (!next) return;
    e.preventDefault();
    setAt(next);
    grid.current?.querySelector<HTMLElement>(`[data-at="${next.month}-${next.block}"]`)?.focus();
  };
  const onPointer = (e: PointerEvent) => {
    // Saat jari digeser, e.target tetap kotak pertama yang disentuh.
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-at]');
    if (!cell || !grid.current?.contains(cell)) return;
    const [month, block] = (cell.dataset.at ?? '').split('-').map(Number);
    if (month !== at.month || block !== at.block) setAt({ month, block });
  };

  return (
    <>
      {typical && (
        <p>
          Rata-rata udara paling bersih {span(typical.cleanest)}, dan paling buruk {span(typical.dirtiest)}.
        </p>
      )}
      <div className="answer air-answer" role="status">
        <b>{`${momentName(at)}${chosen ? `: AQI ${Math.round(chosen.mean)}` : ''}`}</b>
        {chosen ? (
          <>
            <p className="dim">
              {LEVELS[levelOf(chosen.mean)].name}. Rata-rata dari {chosen.count.toLocaleString('id-ID')} pembacaan.
            </p>
            <p className="dim">
              Per jam:{' '}
              {hoursAt(data, year, at)
                .map(({ hour, mean }) => `${clock(hour)} AQI ${mean === null ? '–' : Math.round(mean)}`)
                .join(', ')}
            </p>
          </>
        ) : (
          <p className="dim">Tidak ada data di bulan dan jam ini.</p>
        )}
      </div>
      <div>
        <div
          ref={grid}
          className="air"
          role="grid"
          aria-label="Rata-rata AQI per bulan dan tiga jam"
          onKeyDown={onKeyDown}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
        >
          {Array.from({ length: MONTHS }, (_, month) => (
            <div key={month} role="row">
              <span role="rowheader" aria-label={MONTH_NAMES[month]}>
                {MONTH_NAMES[month].slice(0, 3)}
              </span>
              {Array.from({ length: BLOCKS }, (_, block) => {
                const cell = cellAt(data, year, { month, block });
                const isChosen = month === at.month && block === at.block;
                return (
                  <span
                    key={block}
                    role="gridcell"
                    data-at={`${month}-${block}`}
                    aria-label={describe({ month, block }, cell)}
                    aria-selected={isChosen}
                    tabIndex={isChosen ? 0 : -1}
                  >
                    {cell && <i style={{ backgroundImage: FACES[levelOf(cell.mean)] }} />}
                    {cell ? Math.round(cell.mean) : '–'}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <div className="air-hours" aria-hidden="true">
          <span>Jam</span>
          {Array.from({ length: BLOCKS }, (_, block) => (
            <span key={block}>{String(block * BLOCK_HOURS).padStart(2, '0')}</span>
          ))}
        </div>
      </div>
      <ul className="legend" aria-label="Arti wajah">
        {LEVELS.map(({ name }, level) => (
          <li key={name}>
            <i style={{ backgroundImage: FACES[level] }} />
            {name}, {rangeOf(level)}
          </li>
        ))}
      </ul>
      <p className="dim">
        Angkanya adalah indeks kualitas udara (AQI). Makin tinggi, makin buruk. Arahkan kursor, sentuh, atau pakai tombol panah.
      </p>
    </>
  );
}

export function Air() {
  const [year, setYear] = useState<string | null>(null);
  const loaded = useLoaded('udara', () => fetchData<AirData>('udara.json'));
  if (loaded.state !== 'ready') return <LoadStatus loaded={loaded} what="data AQI" />;
  return (
    <>
      <div className="choices" role="group" aria-label="Tahun">
        {[null, ...Object.keys(loaded.value)].map((y) => (
          <button key={y} type="button" className="btn" aria-pressed={y === year} onClick={() => setYear(y)}>
            {y ?? 'Semua tahun'}
          </button>
        ))}
      </div>
      <Grid data={loaded.value} year={year} />
    </>
  );
}
