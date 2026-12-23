import { SKILLS } from '../content/skills.ts';

const BLOCKS = 10;

export function Skills() {
  return SKILLS.map((group) => (
    <section key={group.name} className="entry">
      <h2>{group.name}</h2>
      <ul className="levels">
        {group.items.map(({ name, level }) => (
          <li key={name}>
            <span>{name}</span>
            <span className="level" aria-hidden="true">
              {Array.from({ length: BLOCKS }, (_, i) => (
                <i key={i} className={i < level / BLOCKS ? 'on' : undefined} />
              ))}
            </span>
            <span>{`${level}%`}</span>
          </li>
        ))}
      </ul>
    </section>
  ));
}
