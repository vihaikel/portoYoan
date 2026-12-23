import { CERTIFICATES, EDUCATION, EXPERIENCES, LEARNING } from '../content/experience.ts';
import { FOLDERS, PROJECTS } from '../content/projects.ts';
import type { OpenWindow } from '../lib/windows.ts';

const PROJECT_IDS = FOLDERS.flatMap((f) => f.projects);

export function Experience({ onOpen }: { onOpen: OpenWindow }) {
  return (
    <>
      {EXPERIENCES.map(({ title, when, about, points, project }) => (
        <section key={title} className="entry">
          <h2>{title}</h2>
          <p className="dim">{`${when}. ${about}.`}</p>
          <ul>
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {project && (
            <div>
              <button type="button" className="btn" onClick={(e) => onOpen(`proyek/${project}`, e.currentTarget)}>
                {`Buka ${PROJECTS[project].name}`}
              </button>
            </div>
          )}
        </section>
      ))}

      <section className="entry">
        <h2>Peran di tiap proyek</h2>
        <ul className="roles">
          {PROJECT_IDS.map((id) => (
            <li key={id}>
              <button type="button" className="link" onClick={(e) => onOpen(`proyek/${id}`, e.currentTarget)}>
                {PROJECTS[id].name}
              </button>
              <span className="dim">{PROJECTS[id].role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="entry">
        <h2>Sertifikat</h2>
        <ul className="roles">
          {CERTIFICATES.map(({ name, when, proof }) => (
            <li key={name}>
              <span>{name}</span>
              <span className="dim">
                {when}
                {proof && (
                  <>
                    {', '}
                    <a href={proof} target="_blank" rel="noopener" aria-label={`Lihat bukti ${name}`}>
                      lihat bukti
                    </a>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="entry">
        <h2>Pendidikan</h2>
        <p>{EDUCATION.title}</p>
        <p className="dim">{`${EDUCATION.when}. ${EDUCATION.about}.`}</p>
      </section>

      <section className="entry">
        <h2>Yang saya pelajari sejauh ini</h2>
        <ol className="timeline">
          {LEARNING.map((step) => (
            <li key={step.when}>
              <b>{step.when}</b>
              <span>{step.what}</span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
