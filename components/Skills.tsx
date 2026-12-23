import { PROJECTS } from '../content/projects.ts';
import { SKILLS } from '../content/skills.ts';
import type { OpenWindow } from '../lib/windows.ts';

export function Skills({ onOpen }: { onOpen: OpenWindow }) {
  return (
    <>
      <p className="dim">Tekan nama proyek untuk melihat pemakaiannya.</p>
      {SKILLS.map((group) => (
        <section key={group.name} className="entry">
          <h2>{group.name}</h2>
          <ul className="roles">
            {group.items.map(({ name, projects = [], note }) => (
              <li key={name}>
                <span>{name}</span>
                <span className="dim links">
                  {note}
                  {projects.map((id) => (
                    <button key={id} type="button" className="link" onClick={(e) => onOpen(`proyek/${id}`, e.currentTarget)}>
                      {PROJECTS[id].name}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
