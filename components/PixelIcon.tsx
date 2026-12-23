/** Gambar kecil dari kotak-kotak. Tiap teks adalah satu baris, # berarti terisi. */
const ICONS = {
  menu: ['###.###', '###.###', '###.###', '.......', '###.###', '###.###', '###.###'],
  tentang: ['..###..', '..###..', '..###..', '.......', '.#####.', '#######', '#######'],
  skills: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'],
  pengalaman: ['..###..', '..#.#..', '#######', '#.....#', '###.###', '#.....#', '#######'],
  project: ['###....', '#######', '#.....#', '#.....#', '#.....#', '#.....#', '#######'],
  linkedin: ['##.....', '##.....', '.......', '##.####', '##.#..#', '##.#..#', '##.#..#'],
  github: ['..#.#..', '#######', '..#.#..', '..#.#..', '..#.#..', '#######', '..#.#..'],
  email: ['.......', '#######', '##...##', '#.#.#.#', '#..#..#', '#######', '.......'],
} as const;

export function PixelIcon({ name }: { name: keyof typeof ICONS }) {
  const dots = ICONS[name].flatMap((row, y) => [...row].map((dot, x) => (dot === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  return (
    <svg className="pixel-icon" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      <path d={dots} fill="currentColor" />
    </svg>
  );
}
