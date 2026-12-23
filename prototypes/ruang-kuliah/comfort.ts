export type Reading = { co2: number; humidity: number; temp: number };

export type Assessment = {
  level: 'Nyaman' | 'Kurang nyaman' | 'Tidak nyaman';
  cause: string;
  /** Yang menentukan hasil: model, batas CO2, atau jarak yang terlalu jauh dari data latih. */
  reason: 'model' | 'co2' | 'anomaly';
};

// Dari models/kmeans_kenyamanan.json. Urutannya ln(CO2), kelembapan, suhu.
const MEAN = [6.280668776356343, 54.52723094094313, 24.369494573947403];
const SCALE = [0.2839775785894127, 10.046383887506037, 2.9306531165050855];
const CENTROIDS = [
  [-0.2077427106239064, -0.4922354990570152, -0.5416618045580962],
  [2.6573002535311785, -0.026258965736014266, -0.18793947653226079],
  [-0.3556065654356117, 0.8712178618344846, 1.0018090962835342],
];
const RESULTS = [
  { level: 'Nyaman', cause: 'udara sejuk' },
  { level: 'Tidak nyaman', cause: 'CO2 tinggi' },
  { level: 'Kurang nyaman', cause: 'hangat dan lembap' },
] as const;

// Dari sketch.ino, kode yang berjalan di ESP32.
const SAFE_CO2 = 1000;
const MAX_DISTANCE = 3.87;

export function nearestCluster({ co2, humidity, temp }: Reading): { cluster: number; distance: number } {
  const z = [Math.log(co2), humidity, temp].map((x, i) => (x - MEAN[i]) / SCALE[i]);
  const distances = CENTROIDS.map((c) => Math.hypot(...c.map((v, i) => v - z[i])));
  const distance = Math.min(...distances);
  return { cluster: distances.indexOf(distance), distance };
}

/** Penilaian yang sama dengan di perangkat: hasil model, lalu dua aturan yang hanya bisa menaikkan status. */
export function assess(reading: Reading): Assessment {
  const { cluster, distance } = nearestCluster(reading);
  if (distance > MAX_DISTANCE) return { level: 'Tidak nyaman', cause: 'di luar pola data latih', reason: 'anomaly' };
  const result = RESULTS[cluster];
  if (reading.co2 >= SAFE_CO2 && result.level !== 'Tidak nyaman') {
    return { level: 'Tidak nyaman', cause: 'CO2 tinggi', reason: 'co2' };
  }
  return { ...result, reason: 'model' };
}
