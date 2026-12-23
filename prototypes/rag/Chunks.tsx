'use client';

import { useId, useState } from 'react';
import { LoadStatus } from '../../components/LoadStatus.tsx';
import { fetchData, useLoaded } from '../../lib/useLoaded.ts';
import { overlapLength } from './chunks.ts';
import type { ChunkData, ChunkPage } from './chunks.ts';

function Chunk({ page, index }: { page: ChunkPage; index: number }) {
  const text = page.chunks[index];
  const repeated = index === 0 ? 0 : overlapLength(page.chunks[index - 1], text);
  return (
    <li>
      <b>{`Potongan ${index + 1} dari ${page.chunks.length}`}</b>
      <span className="dim">{`${text.length.toLocaleString('id-ID')} huruf${
        repeated > 0 ? `, ${repeated} di antaranya diulang dari potongan sebelumnya (redup)` : ''
      }`}</span>
      <p className="chunk">
        {repeated > 0 && <span className="dim">{text.slice(0, repeated)}</span>}
        {text.slice(repeated)}
      </p>
    </li>
  );
}

export function Chunks() {
  const id = useId();
  const [chosen, setChosen] = useState(0);
  const loaded = useLoaded('rag', () => fetchData<ChunkData>('rag.json'));
  if (loaded.state !== 'ready') return <LoadStatus loaded={loaded} what="potongan dokumen" />;
  const { pages, totalChunks, totalPages } = loaded.value;
  const page = pages[chosen];
  return (
    <>
      <p>
        {`Dokumennya Pedoman Magang UNESA 2026: ${totalPages} halaman menjadi ${totalChunks} potongan. Potongan inilah yang nanti dicari saat menjawab pertanyaan. ${pages.length} halaman bisa dilihat di sini.`}
      </p>
      <div className="order">
        <div className="whole">
          <label htmlFor={id}>Halaman</label>
          <select id={id} value={chosen} onChange={(e) => setChosen(Number(e.target.value))}>
            {pages.map((p, i) => (
              <option key={p.pdfPage} value={i}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p role="status">
        {`Halaman cetak ${page.printedPage}. ${
          page.ocr ? 'Halaman ini hasil pindai, jadi teksnya dibaca dengan OCR.' : 'Teksnya diambil langsung dari PDF.'
        }`}
      </p>
      <ol className="ranks">
        {page.chunks.map((text, i) => (
          <Chunk key={text} page={page} index={i} />
        ))}
      </ol>
    </>
  );
}
