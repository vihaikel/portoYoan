'use client';

import { useId, useState } from 'react';
import { LoadStatus } from '../../components/LoadStatus.tsx';
import { fetchData, useLoaded } from '../../lib/useLoaded.ts';
import { CATEGORIES } from './catalog.ts';
import type { Catalog, Category } from './catalog.ts';
import { parseWhole, rankVendors } from './ranking.ts';
import type { Order } from './ranking.ts';

const number = (value: number) => value.toLocaleString('id-ID');
const rupiah = (value: number) => `Rp${number(value)}`;

const MAINS = [...new Set(CATEGORIES.map((c) => c.main))];

type Field = keyof Order;

const FIELDS: readonly { key: Field; name: string }[] = [
  { key: 'quantity', name: 'Jumlah' },
  { key: 'budget', name: 'Total anggaran (Rp)' },
  { key: 'days', name: 'Sisa hari' },
];

function Results({ catalog, category, order }: { catalog: Catalog; category: Category; order: Order }) {
  const { eligible, top } = rankVendors(catalog.vendors, order);
  return (
    <>
      <p role="status">
        {eligible === 0
          ? 'Tidak ada vendor yang memenuhi syarat. Coba naikkan anggaran atau tambah sisa hari.'
          : `${number(eligible)} dari ${number(catalog.vendors.length)} vendor memenuhi syarat. ${
              eligible > top.length ? `Ini ${top.length} teratas.` : 'Ini urutannya.'
            }`}
      </p>
      {top.length > 0 && (
        <ol className="ranks">
          {top.map((v, i) => (
            // ID vendor tidak unik di katalog.
            <li key={i}>
              <b>{`${i + 1}. ${v.id}`}</b>
              <span className="score">{`skor ${v.score.toLocaleString('id-ID', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`}</span>
              <span className="dim">{catalog.items[v.item]}</span>
              <span>{`${rupiah(v.unitPrice)}/${category.unit}, total ${rupiah(v.total)}`}</span>
              <span>{`Kirim ${number(v.leadTime)} hari, risiko ${v.tier}`}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export function Vendors() {
  const id = useId();
  const [file, setFile] = useState(CATEGORIES[0].file);
  const [texts, setTexts] = useState<Record<Field, string>>({ quantity: '200', budget: '3.000.000', days: '14' });
  const loaded = useLoaded(file, () => fetchData<Catalog>(`vendai/${file}.json`));
  const category = CATEGORIES.find((c) => c.file === file) ?? CATEGORIES[0];

  const quantity = parseWhole(texts.quantity);
  const budget = parseWhole(texts.budget);
  const days = parseWhole(texts.days);
  const values = { quantity, budget, days };
  const order = quantity && budget && days ? { quantity, budget, days } : null;

  return (
    <>
      <div className="order">
        <div className="whole">
          <label htmlFor={`${id}-file`}>Kebutuhan</label>
          <select id={`${id}-file`} value={file} onChange={(e) => setFile(e.target.value)}>
            {MAINS.map((main) => (
              <optgroup key={main} label={main}>
                {CATEGORIES.filter((c) => c.main === main).map((c) => (
                  <option key={c.file} value={c.file}>
                    {c.sub}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        {FIELDS.map(({ key, name }) => (
          <div key={key}>
            <label htmlFor={`${id}-${key}`}>{key === 'quantity' ? `${name} (${category.unit})` : name}</label>
            <input
              id={`${id}-${key}`}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={texts[key]}
              aria-invalid={values[key] === null}
              aria-describedby={`${id}-${key}-salah`}
              onChange={(e) => setTexts({ ...texts, [key]: e.target.value })}
              onBlur={() => values[key] && setTexts({ ...texts, [key]: number(values[key]) })}
            />
            <span id={`${id}-${key}-salah`} className="field-error" aria-live="polite">
              {values[key] === null && 'Isi bilangan bulat lebih dari 0.'}
            </span>
          </div>
        ))}
      </div>
      {loaded.state !== 'ready' ? (
        <LoadStatus loaded={loaded} what="katalog vendor" />
      ) : order ? (
        <Results catalog={loaded.value} category={category} order={order} />
      ) : (
        <p className="dim">Perbaiki isian di atas untuk melihat peringkatnya.</p>
      )}
    </>
  );
}
