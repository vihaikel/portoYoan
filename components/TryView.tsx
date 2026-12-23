'use client';

import type { ComponentType } from 'react';
import { PROJECTS } from '../content/projects.ts';
import type { ProjectId } from '../content/projects.ts';
import { useLoaded } from '../lib/useLoaded.ts';
import { LoadStatus } from './LoadStatus.tsx';

/** Kode tiap prototype baru diunduh saat tab Trial dibuka. */
const PROTOTYPES: Partial<Record<ProjectId, () => Promise<ComponentType>>> = {
  'ruang-kuliah': () => import('../prototypes/ruang-kuliah/Comfort.tsx').then((m) => m.Comfort),
  vendai: () => import('../prototypes/vendai/Vendors.tsx').then((m) => m.Vendors),
  'udara-benowo': () => import('../prototypes/udara/Air.tsx').then((m) => m.Air),
  cctv: () => import('../prototypes/cctv/Counter.tsx').then((m) => m.Counter),
  'finger-math': () => import('../prototypes/finger-math/FingerMath.tsx').then((m) => m.FingerMath),
  'fruit-ninja': () => import('../prototypes/fruit-ninja/FruitNinja.tsx').then((m) => m.FruitNinja),
  rag: () => import('../prototypes/rag/Chunks.tsx').then((m) => m.Chunks),
};

export function TryView({ id }: { id: ProjectId }) {
  const loaded = useLoaded(id, async () => {
    const load = PROTOTYPES[id];
    if (!load) throw new Error(`Belum ada prototype untuk ${id}`);
    return { Prototype: await load() };
  });
  return (
    <>
      <p className="dim">{PROJECTS[id].demo?.origin}</p>
      {loaded.state === 'ready' ? <loaded.value.Prototype /> : <LoadStatus loaded={loaded} what="prototype" />}
    </>
  );
}
