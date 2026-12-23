'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { PROJECTS } from '../content/projects.ts';
import type { Project, ProjectId } from '../content/projects.ts';
import { projectTabs, tabAfterKey } from '../lib/tabs.ts';
import type { TabId } from '../lib/tabs.ts';
import { Screenshots } from './Screenshots.tsx';

const TAB_NAMES: Record<TabId, string> = { deskripsi: 'Deskripsi', tampilan: 'Tampilan' };

function Description({ project }: { project: Project }) {
  return (
    <>
      <dl className="facts">
        <dt>Masalah</dt>
        <dd>{project.problem}</dd>
        <dt>Cara kerja</dt>
        <dd>
          <ol>
            {project.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </dd>
        <dt>Hasil</dt>
        <dd>{project.result}</dd>
        <dt>Peran</dt>
        <dd>{project.role}</dd>
        <dt>Alat</dt>
        <dd>{project.tools}</dd>
        {project.note && (
          <>
            <dt>Catatan</dt>
            <dd>{project.note}</dd>
          </>
        )}
      </dl>
      <div className="actions">
        <a className="btn" href={project.repo} target="_blank" rel="noopener">
          Buka kode di GitHub
        </a>
      </div>
    </>
  );
}

export function ProjectView({ id }: { id: ProjectId }) {
  const project = PROJECTS[id];
  const tabs = projectTabs(project);
  const [current, setCurrent] = useState<TabId>('deskripsi');
  const list = useRef<HTMLDivElement>(null);
  const tabDomId = (tab: TabId) => `tab-${id}-${tab}`;
  const panelDomId = `isi-${id}`;

  if (tabs.length === 1) return <Description project={project} />;

  const show = (tab: TabId) => {
    setCurrent(tab);
    list.current?.closest('.win-body')?.scrollTo(0, 0);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const next = tabAfterKey(tabs, current, e.key);
    if (!next) return;
    e.preventDefault();
    show(next);
    document.getElementById(tabDomId(next))?.focus();
  };

  return (
    <>
      <div ref={list} className="tabs" role="tablist" aria-label={`Bagian ${project.name}`} onKeyDown={onKeyDown}>
        {tabs.map((tab) => (
          <button
            key={tab}
            id={tabDomId(tab)}
            type="button"
            role="tab"
            aria-selected={tab === current}
            aria-controls={panelDomId}
            tabIndex={tab === current ? 0 : -1}
            onClick={() => show(tab)}
          >
            {TAB_NAMES[tab]}
          </button>
        ))}
      </div>
      <div id={panelDomId} className="panel" role="tabpanel" aria-labelledby={tabDomId(current)}>
        {current === 'deskripsi' ? <Description project={project} /> : <Screenshots images={project.images} />}
      </div>
    </>
  );
}
