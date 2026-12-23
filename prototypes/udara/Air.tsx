'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { LoadStatus } from '../../components/LoadStatus.tsx';
import { fetchData, useLoaded } from '../../lib/useLoaded.ts';
import { HOURS, MONTHS, cellAt, densityOf, highestCell, moveCell, statusOf } from './air.ts';
import type { AirData, Cell, CellPosition } from './air.ts';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

/** Urutan titik menyala di ubin 4x4, supaya kepadatannya naik merata. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const tile = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" shape-rendering="crispEdges">${body}</svg>`,
  )}")`;

/** Indeks 1 sampai 16 adalah kepadatan titik, indeks 0 untuk kotak tanpa data. */
const PATTERNS = Array.from({ length: 17 }, (_, density) =>
  density === 0
    ? tile('<path d="M0 8L8 0" stroke="#55555d" stroke-width="1"/>')
    : tile(
        BAYER.map((order, i) =>
          order < density ? `<rect x="${(i % 4) * 2}" y="${Math.floor(i / 4) * 2}" width="2" height="2" fill="#cfcfd3"/>` : '',
        ).join(''),
      ),
);

const LEGEND: readonly [name: string, density: number][] = [
  ['tidak ada data', 0],
  ...[60, 100, 140, 175].map((aqi): [string, number] => [`AQI ${aqi}`, densityOf(aqi)]),
];

const clock = (hour: number) => `${String(hour).padStart(2, '0')}.00`;

const momentName = ({ month, hour }: CellPosition) => `${MONTH_NAMES[month]} pukul ${clock(hour)}`;

const describe = (at: CellPosition, cell: Cell | null) =>
  `${momentName(at)}: ${
    cell ? `AQI ${Math.round(cell.mean)}, ${statusOf(cell.mean).toLowerCase()}` : 'tidak ada data'
  }`;

function Grid({ data, year }: { data: AirData; year: string | null }) {
  const [at, setAt] = useState<CellPosition>(() => highestCell(data, year));
  const grid = useRef<HTMLDivElement>(null);
  const chosen = cellAt(data, year, at);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = moveCell(at, e.key);
    if (!next) return;
    e.preventDefault();
    setAt(next);
    grid.current?.querySelector<HTMLElement>(`[data-at="${next.month}-${next.hour}"]`)?.focus();
  };
  const onPointer = (e: PointerEvent) => {
    // Saat jari digeser, e.target tetap kotak pertama yang disentuh.
    const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-at]');
    if (!cell || !grid.current?.contains(cell)) return;
    const [month, hour] = (cell.dataset.at ?? '').split('-').map(Number);
    if (month !== at.month || hour !== at.hour) setAt({ month, hour });
  };

  return (
    <>
      <div className="answer" role="status">
        <b>{`${momentName(at)}${chosen ? `: AQI ${Math.round(chosen.mean)}` : ''}`}</b>
        <p className="dim">
          {chosen
            ? `${statusOf(chosen.mean)}. Rata-rata dari ${chosen.count.toLocaleString('id-ID')} pembacaan.`
            : 'Tidak ada data di bulan dan jam ini.'}
        </p>
      </div>
      <div className="air-wrap">
        <div
          ref={grid}
          className="air"
          role="grid"
          aria-label="Rata-rata AQI per bulan dan jam"
          onKeyDown={onKeyDown}
          onPointerDown={onPointer}
          onPointerMove={onPointer}
        >
          {Array.from({ length: MONTHS }, (_, month) => (
            <div key={month} role="row">
              <span role="rowheader" aria-label={MONTH_NAMES[month]}>
                {MONTH_NAMES[month].slice(0, 3)}
              </span>
              {Array.from({ length: HOURS }, (_, hour) => {
                const cell = cellAt(data, year, { month, hour });
                const isChosen = month === at.month && hour === at.hour;
                return (
                  <span
                    key={hour}
                    role="gridcell"
                    data-at={`${month}-${hour}`}
                    aria-label={describe({ month, hour }, cell)}
                    aria-selected={isChosen}
                    tabIndex={isChosen ? 0 : -1}
                    style={{ backgroundImage: PATTERNS[cell ? densityOf(cell.mean) : 0] }}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="air-hours" aria-hidden="true">
          {[0, 6, 12, 18].map((hour) => (
            <span key={hour}>{clock(hour)}</span>
          ))}
        </div>
      </div>
      <ul className="legend" aria-label="Arti pola">
        {LEGEND.map(([name, density]) => (
          <li key={name}>
            <i style={{ backgroundImage: PATTERNS[density] }} />
            {name}
          </li>
        ))}
      </ul>
      <p className="dim">Makin rapat titiknya, makin buruk udaranya. Arahkan kursor, sentuh, atau pakai tombol panah.</p>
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
