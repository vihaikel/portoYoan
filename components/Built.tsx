'use client';

import { useEffect, useState } from 'react';
import { PROJECTS } from '../content/projects.ts';
import { GLITCH_STEPS, glitchText } from '../lib/glitch.ts';

const LINES = Object.values(PROJECTS).map((project) => project.built);
const HOLD_MS = 2000;
const STEP_MS = 45;

/** "Saya membangun ..." yang berganti ke setiap proyek dengan glitch. calm: berganti tanpa glitch. */
export function Built({ calm }: { calm: boolean }) {
  const [{ at, step }, setTurn] = useState({ at: 0, step: GLITCH_STEPS });
  const isChanging = step < GLITCH_STEPS;

  useEffect(() => {
    const timer = window.setTimeout(
      () => setTurn(isChanging ? { at, step: step + 1 } : { at: (at + 1) % LINES.length, step: calm ? GLITCH_STEPS : 0 }),
      isChanging ? STEP_MS : HOLD_MS,
    );
    return () => window.clearTimeout(timer);
  }, [at, step, isChanging, calm]);

  const text = glitchText(LINES.at(at - 1)!, LINES[at], step);
  return (
    <div>
      {/* Pembaca layar mendapat semuanya sekaligus, tanpa teks acak. */}
      <p className="only-read">{`Saya membangun ${LINES.join('; ')}.`}</p>
      <p aria-hidden="true">Saya membangun</p>
      <div className="built" aria-hidden="true">
        <span className={isChanging ? 'glitch' : undefined} data-text={text}>
          {text}
        </span>
        {/* Semua kalimat ikut mengisi tempatnya, supaya bar di bawahnya tidak naik turun. */}
        {LINES.map((line) => (
          <span key={line} className="spare">
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}
