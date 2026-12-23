export const GLITCH_STEPS = 8;

const NOISE = '#%&<>=+*';

/** Teks di tengah pergantian. Setiap huruf menetap di langkahnya sendiri, sisanya masih acak. */
export function glitchText(from: string, to: string, step: number): string {
  if (step <= 0) return from;
  if (step >= GLITCH_STEPS) return to;
  return Array.from({ length: Math.max(from.length, to.length) }, (_, i) => {
    if (to[i] === ' ') return ' ';
    const settlesAt = 1 + ((i * 7) % GLITCH_STEPS);
    return step >= settlesAt ? (to[i] ?? '') : NOISE[(i * 5 + step * 3) % NOISE.length];
  }).join('');
}
