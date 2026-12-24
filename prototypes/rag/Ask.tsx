'use client';

import { useId, useState } from 'react';
import { LoadStatus } from '../../components/LoadStatus.tsx';
import { fetchData, useLoaded } from '../../lib/useLoaded.ts';
import { pageLabel, verdict } from './questions.ts';
import type { Question } from './questions.ts';

const GROUPS = [
  { name: 'Jawabannya ada di pedoman', inDocument: true },
  { name: 'Jawabannya tidak ada di pedoman', inDocument: false },
] as const;

/** Lama magang: jawabannya singkat, dengan dua halaman sumber. */
const FIRST = 4;

export function Ask() {
  const id = useId();
  const [chosen, setChosen] = useState(FIRST);
  const loaded = useLoaded('rag', () => fetchData<Question[]>('rag.json'));
  if (loaded.state !== 'ready') return <LoadStatus loaded={loaded} what="tanya jawab" />;
  const questions = loaded.value;
  const current = questions[chosen];
  return (
    <>
      <div className="order">
        <div className="whole">
          <label htmlFor={id}>Pertanyaan tentang Pedoman Magang UNESA 2026</label>
          <select id={id} value={chosen} onChange={(e) => setChosen(Number(e.target.value))}>
            {GROUPS.map(({ name, inDocument }) => (
              <optgroup key={name} label={name}>
                {questions.map(
                  (q, i) =>
                    q.inDocument === inDocument && (
                      <option key={q.question} value={i}>
                        {q.question}
                      </option>
                    ),
                )}
              </optgroup>
            ))}
          </select>
        </div>
      </div>
      <div className="answer" role="status">
        <b>{current.question}</b>
        <p>{current.answer ?? 'Jawabannya tidak ditemukan di pedoman.'}</p>
        <p className="dim">{verdict(current)}</p>
      </div>
      {current.sources.length > 0 && (
        <div className="sources">
          <h2>Sumber</h2>
          {current.sources.map((source, i) => (
            <details key={`${chosen}-${source.pdfPage}`} open={i === 0}>
              <summary>{pageLabel(source)}</summary>
              {source.chunks.map((text) => (
                <p key={text} className="chunk">
                  {text}
                </p>
              ))}
            </details>
          ))}
        </div>
      )}
    </>
  );
}
