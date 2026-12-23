import { Desktop } from '../components/Desktop.tsx';
import { PROFILE } from '../content/profile.ts';

export default function Page() {
  return (
    <>
      <Desktop />
      <noscript>
        <p className="no-script">
          Email: <a href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a>
          <br />
          LinkedIn: <a href={PROFILE.linkedin}>{PROFILE.linkedin}</a>
        </p>
      </noscript>
    </>
  );
}
