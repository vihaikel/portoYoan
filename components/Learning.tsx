import { LEARNING } from '../content/learning.ts';

export function Learning() {
  return (
    <>
      <h2>Yang saya pelajari sejauh ini</h2>
      <ol className="timeline">
        {LEARNING.map((step) => (
          <li key={step.when}>
            <b>{step.when}</b>
            <span>{step.what}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
