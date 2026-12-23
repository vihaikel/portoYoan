import { useEffect, useState } from 'react';

export type Loaded<T> =
  | { state: 'loading' }
  | { state: 'ready'; value: T }
  | { state: 'failed'; retry: () => void };

type Outcome<T> = { key: string; value: T } | { key: string; failed: true };

/** Memuat ulang saat key berganti. Hasil yang datang terlambat untuk key lama diabaikan. */
export function useLoaded<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [outcome, setOutcome] = useState<Outcome<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let wanted = true;
    load().then(
      (value) => wanted && setOutcome({ key, value }),
      () => wanted && setOutcome({ key, failed: true }),
    );
    return () => {
      wanted = false;
    };
    // load selalu fungsi baru, yang menentukan isinya adalah key.
  }, [key, attempt]);

  if (outcome?.key !== key) return { state: 'loading' };
  if ('value' in outcome) return { state: 'ready', value: outcome.value };
  return {
    state: 'failed',
    retry: () => {
      setOutcome(null);
      setAttempt(attempt + 1);
    },
  };
}

/** Berkas di public/data. */
export async function fetchData<T>(path: string): Promise<T> {
  const response = await fetch(`/data/${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}
