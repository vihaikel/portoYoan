'use client';

import { useEffect, useRef, useState } from 'react';
import type { ProjectImage } from '../content/projects.ts';

const source = (image: ProjectImage) => `/gambar/${image.file}`;

export function Screenshots({ images }: { images: readonly ProjectImage[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState<ProjectImage | null>(null);

  useEffect(() => {
    if (zoomed) dialog.current?.showModal();
  }, [zoomed]);

  return (
    <>
      {images.map((image) => (
        <figure key={image.file}>
          <button type="button" aria-label={`Perbesar: ${image.caption}`} onClick={() => setZoomed(image)}>
            <img src={source(image)} width={image.width} height={image.height} alt={image.alt} />
          </button>
          <figcaption>{image.caption}</figcaption>
        </figure>
      ))}
      <dialog
        ref={dialog}
        className="zoom"
        aria-label={zoomed?.caption}
        onClose={() => setZoomed(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {zoomed && (
          <>
            <form method="dialog" className="zoom-bar">
              <span>{zoomed.caption}</span>
              <button type="submit" className="btn">
                Tutup gambar
              </button>
            </form>
            <div className="zoom-image" tabIndex={0} role="group" aria-label="Gambar, bisa digeser">
              <img src={source(zoomed)} width={zoomed.width} height={zoomed.height} alt={zoomed.alt} />
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
