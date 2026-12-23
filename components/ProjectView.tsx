'use client';

import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { PROJECTS } from '../content/projects.ts';
import type { Project, ProjectId } from '../content/projects.ts';
import { projectTabs, tabAfterKey } from '../lib/tabs.ts';
import type { TabId } from '../lib/tabs.ts';
import { Screenshots } from './Screenshots.tsx';
import { TryView } from './TryView.tsx';

const TAB_NAMES: Record<TabId, string> = { deskripsi: 'Deskripsi', tampilan: 'Tampilan', trial: 'Trial' };

function Description({ project, onTry }: { project: Project; onTry?: () => void }) {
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
        {onTry && (
          <button type="button" className="btn" onClick={onTry}>
            Trial prototype
          </button>
        )}
        <a className="btn" href={project.repo} target="_blank" rel="noopener">
          Buka kode di GitHub
        </a>
      </div>
    </>
  );
}

type Props = { id: ProjectId; tab: TabId; onTab: (tab: TabId) => void };

export function ProjectView({ id, tab: current, onTab }: Props) {
  const project = PROJECTS[id];
  const tabs = projectTabs(project);
  const list = useRef<HTMLDivElement>(null);
  const tabDomId = (tab: TabId) => `tab-${id}-${tab}`;
  const panelDomId = `isi-${id}`;

  if (tabs.length === 1) return <Description project={project} />;

  const show = (tab: TabId) => {
    onTab(tab);
    list.current?.closest('.win-body')?.scrollTo(0, 0);
  };
  const showAndFocus = (tab: TabId) => {
    show(tab);
    document.getElementById(tabDomId(tab))?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const next = tabAfterKey(tabs, current, e.key);
    if (!next) return;
    e.preventDefault();
    showAndFocus(next);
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
      <div id={panelDomId} className="panel" role="tabpanel" aria-labelledby={tabDomId(current)} tabIndex={-1}>
        {current === 'deskripsi' && (
          <Description project={project} onTry={project.demo && (() => showAndFocus('trial'))} />
        )}
        {current === 'tampilan' && <Screenshots images={project.images} />}
        {current === 'trial' && <TryView id={id} />}
      </div>
    </>
  );
}
