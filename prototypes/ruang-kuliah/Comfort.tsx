'use client';

import { useId, useState } from 'react';
import { assess } from './comfort.ts';
import type { Assessment, Reading } from './comfort.ts';

const SLIDERS: readonly { key: keyof Reading; name: string; unit: string; min: number; max: number; step: number }[] = [
  { key: 'co2', name: 'CO2', unit: ' ppm', min: 400, max: 2000, step: 10 },
  { key: 'humidity', name: 'Kelembapan', unit: '%', min: 20, max: 90, step: 1 },
  { key: 'temp', name: 'Suhu', unit: '°C', min: 16, max: 36, step: 0.5 },
];

const EXPLANATIONS: Record<Assessment['reason'], string> = {
  model: 'Ditentukan model K-Means: kelompok dengan pusat terdekat.',
  co2: 'Dinaikkan aturan pengaman, karena CO2 sudah mencapai 1.000 ppm. Model sendiri menilai udaranya lebih baik.',
  anomaly: 'Terlalu jauh dari semua kelompok yang dikenal model, jadi perangkat meminta ruang atau sensornya diperiksa.',
};

export function Comfort() {
  const id = useId();
  const [reading, setReading] = useState<Reading>({ co2: 520, humidity: 50, temp: 23 });
  const { level, cause, reason } = assess(reading);
  return (
    <>
      <div className="sliders">
        {SLIDERS.map(({ key, name, unit, min, max, step }) => {
          const text = `${reading[key].toLocaleString('id-ID')}${unit}`;
          return (
            <div key={key}>
              <label htmlFor={`${id}-${key}`}>{name}</label>
              <input
                id={`${id}-${key}`}
                type="range"
                min={min}
                max={max}
                step={step}
                value={reading[key]}
                aria-valuetext={text}
                onChange={(e) => setReading({ ...reading, [key]: e.target.valueAsNumber })}
              />
              <output htmlFor={`${id}-${key}`} aria-live="off">
                {text}
              </output>
            </div>
          );
        })}
      </div>
      <div className="answer" role="status">
        <b>{`${level}: ${cause}`}</b>
        <p className="dim">{EXPLANATIONS[reason]}</p>
      </div>
    </>
  );
}
