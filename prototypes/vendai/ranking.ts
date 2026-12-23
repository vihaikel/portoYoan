import type { VendorRow } from './catalog.ts';

export type Order = { quantity: number; budget: number; days: number };

export type RankedVendor = {
  id: string;
  item: number;
  unitPrice: number;
  total: number;
  leadTime: number;
  tier: 'Rendah' | 'Sedang';
  score: number;
};

// Dari models/v1/ranking_config.json.
const WEIGHTS = { risk: 0.5, price: 0.3, leadTime: 0.2 };

/** Bilangan bulat positif, boleh dengan titik ribuan seperti 3.000.000. Selain itu null. */
export function parseWhole(text: string): number | null {
  const clean = text.trim();
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(clean)) return null;
  const value = Number(clean.replaceAll('.', ''));
  return value > 0 && Number.isSafeInteger(value) ? value : null;
}

/** Terkecil bernilai 1, terbesar 0. Jika semuanya sama, semuanya 1. */
function inverseScale(values: number[]): (value: number) => number {
  const max = Math.max(...values);
  const span = max - Math.min(...values);
  return (value) => (span === 0 ? 1 : (max - value) / span);
}

/** Saringan dan skor yang sama dengan rank_vendors() di app/services/ranking.py. */
export function rankVendors(
  vendors: readonly VendorRow[],
  { quantity, budget, days }: Order,
  limit = 5,
): { eligible: number; top: RankedVendor[] } {
  const eligible = vendors.filter(([, , price, minimum, perWeek, leadTime]) => {
    const productionDays = days - leadTime;
    return (
      minimum <= quantity && price * quantity <= budget && productionDays >= 0 && quantity <= (perWeek * productionDays) / 7
    );
  });
  const priceScore = inverseScale(eligible.map((v) => v[2]));
  const leadTimeScore = inverseScale(eligible.map((v) => v[5]));
  const top = eligible
    .map(([id, item, unitPrice, , , leadTime, risk, low]): RankedVendor => ({
      id, item, unitPrice, leadTime,
      total: unitPrice * quantity,
      tier: low ? 'Rendah' : 'Sedang',
      score: WEIGHTS.risk * (1 - risk) + WEIGHTS.price * priceScore(unitPrice) + WEIGHTS.leadTime * leadTimeScore(leadTime),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  return { eligible: eligible.length, top };
}
